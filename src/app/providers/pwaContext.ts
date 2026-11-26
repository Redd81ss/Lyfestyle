import { createContext } from 'react';

import type { PwaInstallOutcome } from '@/services/pwa/pwaService';

export interface PwaContextValue {
  /** Браузер прислал beforeinstallprompt — можно показать кнопку установки. */
  canInstall: boolean;
  /** Приложение запущено в standalone-режиме (установлено на устройство). */
  isInstalled: boolean;
  isOnline: boolean;
  isIos: boolean;
  isIosSafari: boolean;
  /** Есть новая версия, готовая к активации. */
  isUpdateAvailable: boolean;
  /** Service Worker уже закэшировал интерфейс для офлайн-работы. */
  isOfflineReady: boolean;
  /** Service Worker поддерживается и управляет текущей страницей. */
  isServiceWorkerActive: boolean;
  install: () => Promise<PwaInstallOutcome>;
  updateApp: () => Promise<void>;
  /** Запускает проверку обновлений; false — воркер ещё не зарегистрирован. */
  checkForUpdate: () => Promise<boolean>;
}

export const PwaContext = createContext<PwaContextValue | null>(null);
