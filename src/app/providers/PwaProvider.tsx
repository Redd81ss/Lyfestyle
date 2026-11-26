import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

import { useToast } from '@/hooks/useToast';
import {
  getDeferredInstallPrompt,
  getOnlineStatus,
  isIosDevice,
  isIosSafari,
  isServiceWorkerSupported,
  isStandaloneMode,
  promptPwaInstall,
  subscribeToAppInstalled,
  subscribeToInstallPrompt,
  type PwaInstallOutcome,
} from '@/services/pwa/pwaService';
import { PwaContext, type PwaContextValue } from './pwaContext';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Регистрирует Service Worker, следит за установкой приложения,
 * статусом сети и обновлениями, а также показывает тост «Обновить».
 */
export function PwaProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const [canInstall, setCanInstall] = useState(() => getDeferredInstallPrompt() !== null);
  const [isInstalled, setIsInstalled] = useState(isStandaloneMode);
  const [isOnline, setIsOnline] = useState(getOnlineStatus);
  const [isServiceWorkerActive, setIsServiceWorkerActive] = useState(
    () => isServiceWorkerSupported() && navigator.serviceWorker.controller !== null,
  );

  const updateToastShownRef = useRef(false);
  const offlineToastShownRef = useRef(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_swScriptUrl, registration) {
      registrationRef.current = registration ?? null;
      setIsServiceWorkerActive(Boolean(registration?.active));
    },
    onRegisterError(error: unknown) {
      console.error('Не удалось зарегистрировать Service Worker', error);
    },
  });

  const isIos = useMemo(() => isIosDevice(), []);
  const iosSafari = useMemo(() => isIosSafari(), []);

  useEffect(() => {
    setCanInstall(getDeferredInstallPrompt() !== null);
    return subscribeToInstallPrompt(() => {
      setCanInstall(getDeferredInstallPrompt() !== null);
    });
  }, []);

  useEffect(
    () =>
      subscribeToAppInstalled(() => {
        setIsInstalled(true);
        setCanInstall(false);
        notify({
          variant: 'success',
          title: 'Приложение установлено',
          description: 'Personal Life OS теперь открывается как обычное приложение.',
        });
      }),
    [notify],
  );

  useEffect(() => {
    const handleOnline = (): void => setIsOnline(true);
    const handleOffline = (): void => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const displayMode = window.matchMedia('(display-mode: standalone)');

    const handleDisplayModeChange = (event: MediaQueryListEvent): void => {
      if (event.matches) {
        setIsInstalled(true);
      }
    };

    displayMode.addEventListener('change', handleDisplayModeChange);

    return () => displayMode.removeEventListener('change', handleDisplayModeChange);
  }, []);

  useEffect(() => {
    if (!isServiceWorkerSupported()) {
      return undefined;
    }

    const container = navigator.serviceWorker;

    const refreshActiveState = (): void => {
      setIsServiceWorkerActive(container.controller !== null);
    };

    refreshActiveState();
    container.addEventListener('controllerchange', refreshActiveState);

    return () => container.removeEventListener('controllerchange', refreshActiveState);
  }, []);

  useEffect(() => {
    if (!isServiceWorkerSupported()) {
      return undefined;
    }

    const container = navigator.serviceWorker;

    const handleMessage = (event: MessageEvent): void => {
      const data = event.data as { type?: unknown; url?: unknown } | null;

      if (!data || data.type !== 'lifeos:navigate' || typeof data.url !== 'string') {
        return;
      }

      try {
        const target = new URL(data.url, window.location.origin);

        if (target.origin === window.location.origin) {
          window.location.assign(target.href);
        }
      } catch {
        /* Некорректный адрес — игнорируем. */
      }
    };

    container.addEventListener('message', handleMessage);

    return () => container.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (!needRefresh) {
      updateToastShownRef.current = false;
      return;
    }

    if (updateToastShownRef.current) {
      return;
    }

    updateToastShownRef.current = true;

    notify({
      variant: 'info',
      title: 'Доступна новая версия',
      description: 'Обновите приложение, чтобы получить последние изменения.',
      durationMs: null,
      action: {
        label: 'Обновить',
        onClick: () => {
          void updateServiceWorker(true);
        },
      },
    });
  }, [needRefresh, notify, updateServiceWorker]);

  useEffect(() => {
    if (!offlineReady) {
      return;
    }

    if (offlineToastShownRef.current) {
      return;
    }

    offlineToastShownRef.current = true;

    notify({
      variant: 'success',
      title: 'Приложение готово к работе офлайн',
      description: 'Интерфейс сохранён на устройстве и откроется даже без интернета.',
      durationMs: 6000,
    });
  }, [offlineReady, notify]);

  useEffect(() => {
    if (!isServiceWorkerSupported()) {
      return undefined;
    }

    const checkForUpdates = (): void => {
      const registration = registrationRef.current;

      if (registration) {
        void registration.update().catch(() => undefined);
      }
    };

    window.addEventListener('focus', checkForUpdates);
    const interval = window.setInterval(checkForUpdates, UPDATE_CHECK_INTERVAL_MS);

    return () => {
      window.removeEventListener('focus', checkForUpdates);
      window.clearInterval(interval);
    };
  }, []);

  const install = useCallback(async (): Promise<PwaInstallOutcome> => {
    const outcome = await promptPwaInstall();

    if (outcome === 'accepted') {
      notify({
        variant: 'success',
        title: 'Установка запущена',
        description: 'Подтвердите установку приложения в диалоге браузера.',
      });
    } else if (outcome === 'dismissed') {
      notify({
        variant: 'info',
        title: 'Установка отменена',
        description: 'Установить приложение можно позже из раздела «Настройки».',
      });
    } else {
      notify({
        variant: 'info',
        title: 'Установка недоступна',
        description: 'Используйте меню браузера: «Установить приложение» или «Добавить на главный экран».',
      });
    }

    return outcome;
  }, [notify]);

  const updateApp = useCallback(async (): Promise<void> => {
    await updateServiceWorker(true);
  }, [updateServiceWorker]);

  const checkForUpdate = useCallback(async (): Promise<boolean> => {
    if (!isServiceWorkerSupported()) {
      return false;
    }

    try {
      const registration =
        registrationRef.current ?? (await navigator.serviceWorker.getRegistration());

      if (!registration) {
        return false;
      }

      registrationRef.current = registration;
      await registration.update();
      return true;
    } catch {
      return false;
    }
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstall,
      isInstalled,
      isOnline,
      isIos,
      isIosSafari: iosSafari,
      isUpdateAvailable: needRefresh,
      isOfflineReady: offlineReady,
      isServiceWorkerActive,
      install,
      updateApp,
      checkForUpdate,
    }),
    [
      canInstall,
      isInstalled,
      isOnline,
      isIos,
      iosSafari,
      needRefresh,
      offlineReady,
      isServiceWorkerActive,
      install,
      updateApp,
      checkForUpdate,
    ],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

