import { Bell, BellOff, BellRing, TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import type { NotificationPermissionState } from '@/services/notifications/notificationService';

interface FinanceReminderBannerProps {
  remindersEnabled: boolean;
  permission: NotificationPermissionState;
  isRequesting: boolean;
  onEnable: () => void;
  onRequestPermission: () => void;
}

/** Состояние уведомлений о списаниях: включает планировщик и разрешение браузера. */
export function FinanceReminderBanner({
  remindersEnabled,
  permission,
  isRequesting,
  onEnable,
  onRequestPermission,
}: FinanceReminderBannerProps) {
  const isGranted = permission === 'granted';
  const isUnsupported = permission === 'unsupported';
  const isDenied = permission === 'denied';

  if (remindersEnabled && isGranted) {
    return null;
  }

  const description = !remindersEnabled
    ? 'Включите уведомления — приложение напомнит о списании за выбранное число дней.'
    : isUnsupported
      ? 'Браузер не поддерживает системные уведомления: напоминания появятся только внутри приложения.'
      : isDenied
        ? 'Системные уведомления заблокированы для сайта. Внутренние напоминания продолжат работать.'
        : 'Разрешите уведомления браузера, чтобы не пропустить списание подписки или аренды.';

  return (
    <Card className="app-card-pad mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-lg',
            remindersEnabled ? 'bg-warning-soft text-warning' : 'bg-accent-soft text-accent',
          )}
          aria-hidden
        >
          {remindersEnabled ? (
            <BellRing size={16} strokeWidth={2} />
          ) : (
            <BellOff size={16} strokeWidth={2} />
          )}
        </span>

        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink">
            {remindersEnabled
              ? 'Напоминания о списаниях работают внутри приложения'
              : 'Напоминания о списаниях выключены'}
          </p>
          <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">{description}</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {!remindersEnabled ? (
          <Button
            size="sm"
            variant="primary"
            icon={Bell}
            onClick={onEnable}
            disabled={isRequesting}
          >
            {isRequesting ? 'Включаем…' : 'Включить напоминания'}
          </Button>
        ) : null}

        {remindersEnabled && !isGranted && !isUnsupported && !isDenied ? (
          <Button
            size="sm"
            variant="secondary"
            icon={BellRing}
            onClick={onRequestPermission}
            disabled={isRequesting}
          >
            Разрешить уведомления
          </Button>
        ) : null}

        {remindersEnabled && isUnsupported ? (
          <StatusBadge tone="neutral">Системные уведомления не поддерживаются</StatusBadge>
        ) : null}

        {remindersEnabled && isDenied ? (
          <StatusBadge tone="danger" icon={TriangleAlert}>
            Заблокировано в браузере
          </StatusBadge>
        ) : null}
      </div>
    </Card>
  );
}
