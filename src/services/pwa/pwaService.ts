export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

export type PwaInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

type NavigatorWithStandalone = Navigator & { standalone?: boolean };

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let captureInitialized = false;

const installPromptListeners = new Set<() => void>();
const appInstalledListeners = new Set<() => void>();

function emitInstallPromptChange(): void {
  installPromptListeners.forEach((listener) => listener());
}

/**
 * Перехватывает beforeinstallprompt как можно раньше (вызывается из main.tsx).
 * Браузер разрешает вызвать prompt() только для сохранённого события.
 */
export function initPwaInstallPromptCapture(): void {
  if (captureInitialized || typeof window === 'undefined') {
    return;
  }

  captureInitialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    emitInstallPromptChange();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    emitInstallPromptChange();
    appInstalledListeners.forEach((listener) => listener());
  });
}

export function getDeferredInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredInstallPrompt;
}

export function subscribeToInstallPrompt(listener: () => void): () => void {
  initPwaInstallPromptCapture();
  installPromptListeners.add(listener);

  return () => {
    installPromptListeners.delete(listener);
  };
}

export function subscribeToAppInstalled(listener: () => void): () => void {
  initPwaInstallPromptCapture();
  appInstalledListeners.add(listener);

  return () => {
    appInstalledListeners.delete(listener);
  };
}

/** Открывает системный диалог установки. Возвращает выбор пользователя. */
export async function promptPwaInstall(): Promise<PwaInstallOutcome> {
  const promptEvent = deferredInstallPrompt;

  if (!promptEvent) {
    return 'unavailable';
  }

  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;

    // Одно и то же событие нельзя показывать повторно.
    deferredInstallPrompt = null;
    emitInstallPromptChange();

    return choice.outcome;
  } catch {
    deferredInstallPrompt = null;
    emitInstallPromptChange();
    return 'unavailable';
  }
}

/** Приложение открыто в standalone-режиме (установлено) или в обычной вкладке. */
export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const displayModeStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = (window.navigator as NavigatorWithStandalone).standalone === true;

  return displayModeStandalone || iosStandalone;
}

/** iPhone, iPad и iPadOS в режиме «как на Mac». */
export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }

  const iOSUserAgent = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const iPadOsDesktopMode = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

  return iOSUserAgent || iPadOsDesktopMode;
}

/** Именно Safari на iOS: только он показывает пункт «На экран „Домой“». */
export function isIosSafari(): boolean {
  if (!isIosDevice() || typeof navigator === 'undefined') {
    return false;
  }

  return /safari/i.test(navigator.userAgent) && !/(crios|fxios|edgios|opios|chrome|android)/i.test(navigator.userAgent);
}

export function getOnlineStatus(): boolean {
  if (typeof navigator === 'undefined') {
    return true;
  }

  return navigator.onLine;
}

export function isServiceWorkerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}
