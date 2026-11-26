import {
  Bell,
  CalendarCheck2,
  Check,
  Pencil,
  Repeat,
  Trash2,
  TriangleAlert,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import { formatMoney, getBillingPeriod, getFinanceCategory, getPaymentReminderLabel } from '@/services/finance/catalog';
import {
  formatFinanceDate,
  formatPaymentCountdown,
  getPaymentDateInfo,
} from '@/services/finance/datetime';
import type { RecurringPayment } from '@/services/finance/types';

export interface RecurringPaymentHandlers {
  onEdit: (payment: RecurringPayment) => void;
  onDelete: (payment: RecurringPayment) => void;
  onMarkPaid: (payment: RecurringPayment) => void;
}

interface RecurringPaymentItemProps extends RecurringPaymentHandlers {
  payment: RecurringPayment;
  now: Date;
  isProcessing: boolean;
}

/** Строка регулярного платежа с индикатором срочности и быстрыми действиями. */
export function RecurringPaymentItem({
  payment,
  now,
  isProcessing,
  onEdit,
  onDelete,
  onMarkPaid,
}: RecurringPaymentItemProps) {
  const info = getPaymentDateInfo(payment.nextPaymentDate, now);
  const category = getFinanceCategory(payment.category);
  const period = getBillingPeriod(payment.period);
  const tone: StatusTone = info.isOverdue ? 'danger' : info.isUrgent ? 'warning' : 'neutral';
  const urgentStyle =
    info.isOverdue || info.isUrgent
      ? { boxShadow: `inset 3px 0 0 var(${info.isOverdue ? '--tone-danger' : '--tone-warning'})` }
      : undefined;

  return (
    <li
      className={cn('app-row-pad app-section-pad', info.isUrgent && 'bg-warning-soft')}
      style={urgentStyle}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-[13.5px] leading-snug font-medium text-ink">{payment.title}</h3>

            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap"
              style={{ backgroundColor: `${category.color}1f`, color: category.color }}
            >
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: category.color }}
                aria-hidden
              />
              {category.label}
            </span>

            <StatusBadge tone="neutral" icon={Repeat}>
              {period.label}
            </StatusBadge>

            {payment.reminderDaysBefore !== null ? (
              <StatusBadge tone="accent" icon={Bell}>
                {getPaymentReminderLabel(payment.reminderDaysBefore)}
              </StatusBadge>
            ) : null}

            {payment.reminderInSchedule && payment.scheduleEventId ? (
              <StatusBadge tone="success" icon={CalendarCheck2}>
                В расписании
              </StatusBadge>
            ) : null}
          </div>

          {payment.notes ? (
            <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-ink-muted">
              {payment.notes}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-start justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
          <p className="text-[15px] leading-tight font-semibold text-ink">
            {formatMoney(payment.amount, payment.currency)}
          </p>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge tone={tone} icon={info.isUrgent || info.isOverdue ? TriangleAlert : undefined}>
              {formatPaymentCountdown(info.daysLeft)}
            </StatusBadge>
            <p className="text-[11.5px] text-ink-muted">
              {formatFinanceDate(payment.nextPaymentDate)}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1">
        <Button
          size="sm"
          variant="secondary"
          icon={Check}
          className="flex-1 justify-center hover:bg-success-soft sm:flex-none"
          style={{ borderColor: 'var(--tone-success)', color: 'var(--tone-success)' }}
          disabled={isProcessing}
          onClick={() => onMarkPaid(payment)}
        >
          {isProcessing ? 'Сдвигаем…' : 'Оплачено в этом периоде'}
        </Button>

        <button
          type="button"
          onClick={() => onEdit(payment)}
          aria-label={`Изменить «${payment.title}»`}
          title="Редактировать"
          className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
        >
          <Pencil size={14} aria-hidden />
        </button>

        <button
          type="button"
          onClick={() => onDelete(payment)}
          aria-label={`Удалить «${payment.title}»`}
          title="Удалить"
          className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 size={14} aria-hidden />
        </button>
      </div>
    </li>
  );
}
