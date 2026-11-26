import { CalendarClock, CalendarRange, Wallet } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { StatusBadge, type StatusTone } from '@/components/ui/StatusBadge';
import { getRecurringTotals, getNearestPayment } from '@/services/finance/calculations';
import { formatMoney } from '@/services/finance/catalog';
import {
  formatFinanceDate,
  formatPaymentCountdown,
  getPaymentDateInfo,
} from '@/services/finance/datetime';
import type { CurrencyTotal, RecurringPayment } from '@/services/finance/types';

interface TotalsCardProps {
  label: string;
  hint: string;
  icon: typeof Wallet;
  totals: CurrencyTotal[];
  field: 'monthly' | 'yearly';
}

function TotalsCard({ label, hint, icon: Icon, totals, field }: TotalsCardProps) {
  return (
    <Card className="app-card-pad">
      <div className="flex items-center gap-2.5">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"
          aria-hidden
        >
          <Icon size={16} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-ink-soft">{label}</p>
          <p className="text-[11px] leading-snug text-ink-muted">{hint}</p>
        </div>
      </div>

      {totals.length === 0 ? (
        <p className="mt-3 text-[20px] leading-tight font-semibold text-ink">—</p>
      ) : (
        <div className="mt-3 space-y-1">
          <p className="text-[20px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            {formatMoney(totals[0][field], totals[0].currency)}
          </p>
          {totals.slice(1).map((total) => (
            <p key={total.currency} className="text-[12px] text-ink-muted">
              + {formatMoney(total[field], total.currency)}
            </p>
          ))}
          {totals.length > 1 ? (
            <p className="text-[11px] leading-snug text-ink-muted">
              Суммы по валютам считаются отдельно
            </p>
          ) : null}
        </div>
      )}
    </Card>
  );
}

interface NearestPaymentCardProps {
  payments: RecurringPayment[];
  now: Date;
}

function NearestPaymentCard({ payments, now }: NearestPaymentCardProps) {
  const nearest = getNearestPayment(payments);
  const info = nearest ? getPaymentDateInfo(nearest.nextPaymentDate, now) : null;
  const tone: StatusTone = info?.isOverdue ? 'danger' : info?.isUrgent ? 'warning' : 'accent';

  return (
    <Card className="app-card-pad">
      <div className="flex items-center gap-2.5">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"
          aria-hidden
        >
          <CalendarClock size={16} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-ink-soft">Ближайший платёж</p>
          <p className="text-[11px] leading-snug text-ink-muted">
            Название, сумма и срок до списания
          </p>
        </div>
      </div>

      {!nearest || !info ? (
        <p className="mt-3 text-[13px] text-ink-muted">Регулярных платежей пока нет.</p>
      ) : (
        <div className="mt-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-[14px] font-medium text-ink">{nearest.title}</p>
            <StatusBadge tone={tone}>{formatPaymentCountdown(info.daysLeft)}</StatusBadge>
          </div>
          <p className="mt-1 text-[20px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            {formatMoney(nearest.amount, nearest.currency)}
          </p>
          <p className="mt-1 text-[11.5px] text-ink-muted">
            Списание {formatFinanceDate(nearest.nextPaymentDate)}
          </p>
        </div>
      )}
    </Card>
  );
}

interface FinanceSummaryProps {
  payments: RecurringPayment[];
  now: Date;
}

/** KPI регулярных трат: месяц, год и ближайшее списание. */
export function FinanceSummary({ payments, now }: FinanceSummaryProps) {
  const totals = getRecurringTotals(payments);

  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <TotalsCard
        label="Регулярные траты в месяц"
        hint="Все платежи в пересчёте на месяц"
        icon={Wallet}
        totals={totals}
        field="monthly"
      />
      <TotalsCard
        label="Регулярные траты в год"
        hint="С учётом ежемесячных, недельных и годовых"
        icon={CalendarRange}
        totals={totals}
        field="yearly"
      />
      <NearestPaymentCard payments={payments} now={now} />
    </div>
  );
}
