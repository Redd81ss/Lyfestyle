import { Check, TriangleAlert, Wallet } from 'lucide-react';

import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';
import { formatMoney, getFinanceCategory } from '@/services/finance/catalog';
import {
  formatFinanceDate,
  formatPaymentCountdown,
  getPaymentDateInfo,
} from '@/services/finance/datetime';
import type { RecurringPayment } from '@/services/finance/types';

import { DashboardActionLink, DashboardWidget, WidgetLoading } from './DashboardWidget';
import { getUpcomingPayments, PAYMENTS_WIDGET_LIMIT } from '../utils';

interface UpcomingPaymentsWidgetProps {
  payments: RecurringPayment[];
  now: Date;
  isLoading: boolean;
  processingId: string | null;
  onMarkPaid: (payment: RecurringPayment) => void;
}

/** Виджет «Ближайшие списания»: платежи на ближайшую неделю. */
export function UpcomingPaymentsWidget({
  payments,
  now,
  isLoading,
  processingId,
  onMarkPaid,
}: UpcomingPaymentsWidgetProps) {
  const upcoming = getUpcomingPayments(payments, now);
  const visible = upcoming.slice(0, PAYMENTS_WIDGET_LIMIT);
  const hiddenCount = Math.max(0, upcoming.length - visible.length);
  const hasOverdue = upcoming.some(({ daysLeft }) => daysLeft < 0);

  return (
    <DashboardWidget
      title="Ближайшие списания"
      description="Регулярные платежи на ближайшую неделю и просроченные."
      icon={Wallet}
      to="/finance"
      linkLabel="Все платежи"
      badge={
        <StatusBadge tone={hasOverdue ? 'danger' : 'accent'}>
          {upcoming.length} к оплате
        </StatusBadge>
      }
      footer={
        hiddenCount > 0
          ? `Ещё ${hiddenCount} ${pluralize(hiddenCount, 'платёж', 'платежа', 'платежей')} — в разделе «Финансы».`
          : visible.length > 0
            ? 'Отметка оплаты автоматически сдвинет дату следующего списания.'
            : undefined
      }
    >
      {isLoading ? (
        <WidgetLoading label="Загружаем платежи…" />
      ) : visible.length === 0 ? (
        <div className="px-4 py-6">
          <EmptyState
            icon={Wallet}
            title="Ближайших списаний нет"
            description="В ближайшие 7 дней регулярных платежей не предвидится."
            action={
              <DashboardActionLink to="/finance" icon={Wallet}>
                Открыть финансы
              </DashboardActionLink>
            }
          />
        </div>
      ) : (
        <ul className="app-divide">
          {visible.map(({ payment, daysLeft }) => {
            const category = getFinanceCategory(payment.category);
            const info = getPaymentDateInfo(payment.nextPaymentDate, now);
            const tone = info.isOverdue ? 'danger' : info.isUrgent ? 'warning' : 'neutral';
            const isProcessing = processingId === payment.id;

            return (
              <li
                key={payment.id}
                className={cn('app-row-pad app-section-pad', info.isUrgent && 'bg-warning-soft')}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: category.color }}
                    aria-hidden
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-[13px] leading-snug font-medium text-ink">
                        {payment.title}
                      </h3>

                      <StatusBadge
                        tone={tone}
                        icon={info.isUrgent || info.isOverdue ? TriangleAlert : undefined}
                      >
                        {formatPaymentCountdown(daysLeft)}
                      </StatusBadge>
                    </div>

                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {category.label} · {formatFinanceDate(payment.nextPaymentDate)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <p className="text-[13.5px] leading-tight font-semibold text-ink tabular-nums">
                      {formatMoney(payment.amount, payment.currency)}
                    </p>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => onMarkPaid(payment)}
                      aria-label={`Отметить «${payment.title}» оплаченным`}
                      title="Отметить оплаченным"
                      className="grid size-7 place-items-center rounded-md border border-line bg-surface text-ink-muted transition-colors hover:border-success hover:bg-success-soft hover:text-success disabled:pointer-events-none disabled:opacity-50"
                    >
                      <Check size={13} strokeWidth={2.5} aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardWidget>
  );
}
