import { useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  Download,
  RefreshCw,
  Share2,
  Smartphone,
  TriangleAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { usePwa } from '@/hooks/usePwa';
import { useToast } from '@/hooks/useToast';
import { APP_NAME } from '@/lib/appInfo';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

export function PwaSection() {
  const {
    canInstall,
    isInstalled,
    isOnline,
    isIos,
    isIosSafari,
    isUpdateAvailable,
    isOfflineReady,
    isServiceWorkerActive,
    install,
    updateApp,
    checkForUpdate,
  } = usePwa();
  const { notify } = useToast();
  const [isInstalling, setIsInstalling] = useState(false);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);

  const offlineCacheReady = isOfflineReady || isServiceWorkerActive;

  const installDescription = isInstalled
    ? 'Приложение запущено как самостоятельное окно и добавлено на устройство.'
    : canInstall
      ? `Установите ${APP_NAME}, чтобы открывать его с рабочего стола или главного экрана.`
      : isIos
        ? 'На iPhone и iPad установка выполняется из Safari через меню «Поделиться».'
        : 'Браузер не предложил установку. Используйте меню браузера: «Установить приложение» или «Добавить на главный экран».';

  const swDescription = isServiceWorkerActive
    ? 'Service Worker активен: HTML, JS, CSS, иконки и шрифты закэшированы на устройстве.'
    : import.meta.env.DEV
      ? 'В dev-режиме Service Worker отключён. Проверьте офлайн-режим в production-сборке: npm run build и npm run preview.'
      : 'Service Worker ещё активируется. Офлайн-доступ станет доступен после первой полной загрузки.';

  const handleInstall = async (): Promise<void> => {
    setIsInstalling(true);

    try {
      await install();
    } finally {
      setIsInstalling(false);
    }
  };

  const handleCheckUpdates = async (): Promise<void> => {
    setIsCheckingUpdates(true);

    try {
      const supported = await checkForUpdate();

      if (!supported) {
        notify({
          variant: 'info',
          title: 'Service Worker ещё не зарегистрирован',
          description: 'Проверка обновлений работает в production-сборке и в установленном приложении.',
        });
        return;
      }

      notify({
        variant: 'info',
        title: 'Проверяем обновления',
        description: 'Если новая версия найдена, появится кнопка «Обновить».',
      });
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  return (
    <SettingsSection
      id="pwa"
      title="Приложение и установка (PWA)"
      description="Работа из любого раздела без интернета, установка на смартфон и ПК, статус соединения."
      icon={Smartphone}
      footer={
        <p className="text-[11.5px] leading-snug text-ink-muted">
          Установленное приложение открывается в отдельном окне и работает офлайн. Все данные
          по-прежнему хранятся только на этом устройстве.
        </p>
      }
    >
      <SettingsRow
        title="Статус приложения"
        description={
          isInstalled
            ? 'Приложение установлено на устройство и открыто в standalone-режиме.'
            : 'Приложение открыто в браузере. Его можно установить на устройство.'
        }
        control={
          <StatusBadge
            tone={isInstalled ? 'success' : 'accent'}
            icon={isInstalled ? CheckCircle2 : Smartphone}
          >
            {isInstalled ? 'Установлено' : 'Открыто в браузере'}
          </StatusBadge>
        }
      />

      <SettingsRow
        title="Подключение к сети"
        description={
          isOnline
            ? 'Соединение активно. Данные сохраняются локально и доступны без сервера.'
            : 'Интернет недоступен. Приложение продолжает работать с локальными данными.'
        }
        control={
          <StatusBadge tone={isOnline ? 'success' : 'warning'} icon={isOnline ? Wifi : WifiOff}>
            {isOnline ? 'Онлайн' : 'Офлайн'}
          </StatusBadge>
        }
      />

      <SettingsRow
        title="Офлайн-доступ"
        description={swDescription}
        control={
          <StatusBadge
            tone={offlineCacheReady ? 'success' : 'neutral'}
            icon={offlineCacheReady ? CloudDownload : TriangleAlert}
          >
            {isOfflineReady ? 'Кэш готов' : isServiceWorkerActive ? 'Кэшируется' : 'Не активен'}
          </StatusBadge>
        }
      />

      <SettingsRow
        title="Установка на устройство"
        description={installDescription}
        control={
          canInstall ? (
            <Button
              variant="primary"
              icon={Download}
              onClick={() => void handleInstall()}
              disabled={isInstalling}
            >
              {isInstalling ? 'Устанавливаем…' : 'Установить приложение на устройство'}
            </Button>
          ) : (
            <StatusBadge
              tone={isInstalled ? 'success' : 'neutral'}
              icon={isInstalled ? CheckCircle2 : Smartphone}
            >
              {isInstalled ? 'Уже установлено' : 'Недоступно в этом браузере'}
            </StatusBadge>
          )
        }
      />

      <SettingsRow
        title="Обновления"
        description={
          isUpdateAvailable
            ? 'Новая версия загружена. Обновите приложение, чтобы применить изменения.'
            : 'Проверка новых версий выполняется при запуске и возвращении на вкладку.'
        }
        control={
          <div className="flex flex-wrap items-center gap-2">
            {isUpdateAvailable ? (
              <Button size="sm" variant="primary" icon={RefreshCw} onClick={() => void updateApp()}>
                Обновить приложение
              </Button>
            ) : (
              <StatusBadge tone="neutral" icon={RefreshCw}>
                Актуальная версия
              </StatusBadge>
            )}

            <Button
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              onClick={() => void handleCheckUpdates()}
              disabled={isCheckingUpdates}
            >
              {isCheckingUpdates ? 'Проверяем…' : 'Проверить обновления'}
            </Button>
          </div>
        }
      />

      {!isInstalled && isIos ? (
        <div className="app-row-pad app-section-pad">
          <div className="flex items-start gap-2.5 rounded-lg bg-accent-soft px-3 py-2.5 text-accent">
            <Share2 size={15} className="mt-0.5 shrink-0" aria-hidden />
            <div>
              <p className="text-[12px] font-medium">Установка на iPhone и iPad</p>
              <p className="mt-0.5 text-[12px] leading-snug">
                {isIosSafari
                  ? 'Нажмите «Поделиться» → «На экран „Домой“», затем подтвердите установку.'
                  : 'Откройте приложение в Safari и нажмите «Поделиться» → «На экран „Домой“».'}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </SettingsSection>
  );
}

