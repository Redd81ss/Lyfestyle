import { Bell, BellRing, ShieldCheck, TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import { Switch } from '@/components/ui/Switch';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import {
  PERMISSION_LABELS,
  showTestNotification,
} from '@/services/notifications/notificationService';
import type { NotificationPermissionState } from '@/services/notifications/notificationService';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

const PERMISSION_TONES: Record<NotificationPermissionState, StatusTone> = {
  granted: 'success',
  denied: 'danger',
  default: 'warning',
  unsupported: 'neutral',
};

export function NotificationsSection() {
  const { settings, setNotificationsEnabled } = useSettings();
  const { permission, isSupported, isGranted, isDenied, request } = useNotificationPermission();
  const { notify } = useToast();

  const handleRequest = async () => {
    const next = await request();

    if (next === 'granted') {
      notify({
        variant: 'success',
        title: 'Уведомления разрешены',
        description: 'Можно отправить тестовое уведомление, чтобы проверить, как оно выглядит.',
      });
      return;
    }

    if (next === 'denied') {
      notify({
        variant: 'error',
        title: 'Браузер заблокировал уведомления',
        description: 'Откройте настройки сайта (значок замка в адресной строке) и разрешите уведомления.',
      });
      return;
    }

    notify({
      variant: 'info',
      title: 'Разрешение не выдано',
      description: 'Запрос можно отправить повторно в любой момент.',
    });
  };

  const handleTest = async () => {
    const shown = await showTestNotification();

    notify(
      shown
        ? {
            variant: 'success',
            title: 'Тестовое уведомление отправлено',
            description: 'Если его не видно, проверьте режим «Не беспокоить» в системе.',
          }
        : {
            variant: 'error',
            title: 'Не удалось отправить уведомление',
            description: 'Проверьте разрешения браузера для этого сайта.',
          },
    );
  };

  return (
    <SettingsSection
      id="notifications"
      title="Уведомления"
      description="Разрешения браузера на системные напоминания о событиях, задачах, привычках и списаниях."
      icon={Bell}
      footer={
        <p className="text-[11.5px] leading-snug text-ink-muted">
          Планировщик напоминаний работает, пока приложение открыто: раз в 20 секунд он проверяет
          события расписания, задачи и привычки. Системные уведомления отправляются через
          Service Worker, если он активен, — так они корректно работают на мобильных устройствах.
        </p>
      }
    >
      <SettingsRow
        title="Разрешение браузера"
        description={
          isGranted
            ? 'Уведомления разрешены для этого сайта.'
            : 'Браузер запросит подтверждение при первом запросе.'
        }
        control={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={PERMISSION_TONES[permission]}
              icon={isGranted ? ShieldCheck : TriangleAlert}
            >
              {PERMISSION_LABELS[permission]}
            </StatusBadge>

            {isGranted ? null : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void handleRequest()}
                disabled={!isSupported || permission === 'denied'}
              >
                Запросить разрешение
              </Button>
            )}
          </div>
        }
      />

      <SettingsRow
        title="Напоминания"
        description={
          isGranted
            ? 'Планировщик присылает напоминания о событиях, задачах и привычках, пока приложение открыто.'
            : 'Системные уведомления не разрешены — напоминания будут показаны внутри приложения.'
        }
        control={
          <Switch
            label="Напоминания включены"
            checked={settings.notifications.remindersEnabled}
            onChange={setNotificationsEnabled}
          />
        }
      />

      <SettingsRow
        title="Проверка уведомления"
        description="Отправит системное уведомление с текущего устройства."
        control={
          <Button
            size="sm"
            variant="secondary"
            icon={BellRing}
            onClick={() => void handleTest()}
            disabled={!isGranted}
          >
            Проверить уведомление
          </Button>
        }
      />

      {isDenied ? (
        <div className="app-row-pad app-section-pad">
          <div className="flex items-start gap-2.5 rounded-lg bg-danger-soft px-3 py-2.5 text-danger">
            <TriangleAlert size={15} className="mt-0.5 shrink-0" aria-hidden />
            <p className="text-[12px] leading-snug">
              Уведомления заблокированы на уровне сайта. Нажмите на значок замка рядом с адресом,
              откройте «Уведомления» и выберите «Разрешить», затем перезагрузите страницу.
            </p>
          </div>
        </div>
      ) : null}
    </SettingsSection>
  );
}
