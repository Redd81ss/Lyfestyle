import { Check, Gift, Heart } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/services/finance/catalog';
import type { WishlistTotal } from '@/services/wishlist/types';

import type { WishlistStatusCounts } from '../utils';

interface WishlistSummaryProps {
  categoryName: string;
  totals: WishlistTotal[];
  counts: WishlistStatusCounts;
}

interface SummaryCardProps {
  label: string;
  value: string;
  hint: string;
  icon: typeof Gift;
  tone: 'accent' | 'success' | 'neutral';
}

const ICON_TONE_CLASSES: Record<SummaryCardProps['tone'], string> = {
  accent: 'bg-accent-soft text-accent',
  success: 'bg-success-soft text-success',
  neutral: 'bg-subtle text-ink-soft',
};

const VALUE_TONE_CLASSES: Record<SummaryCardProps['tone'], string> = {
  accent: 'text-ink',
  success: 'text-success',
  neutral: 'text-ink',
};

function SummaryCard({ label, value, hint, icon: Icon, tone }: SummaryCardProps) {
  return (
    <Card className="app-card-pad flex items-start gap-3">
      <span
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-lg',
          ICON_TONE_CLASSES[tone],
        )}
        aria-hidden
      >
        <Icon size={16} strokeWidth={2} />
      </span>

      <div className="min-w-0">
        <p className="text-[11.5px] font-medium text-ink-muted">{label}</p>
        <p
          className={cn(
            'mt-0.5 truncate text-[16px] leading-tight font-semibold',
            VALUE_TONE_CLASSES[tone],
          )}
        >
          {value}
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">{hint}</p>
      </div>
    </Card>
  );
}

/** Сводка: сумма желаний в выбранной категории и количество по статусам. */
export function WishlistSummary({ categoryName, totals, counts }: WishlistSummaryProps) {
  const primary = totals[0];
  const otherCurrencies = totals.slice(1);
  const totalValue = primary ? formatMoney(primary.amount, primary.currency) : '—';
  const totalHint = primary
    ? `Учтено позиций: ${primary.count}${
        otherCurrencies.length > 0
          ? ` · ${otherCurrencies.map((total) => formatMoney(total.amount, total.currency)).join(', ')}`
          : ''
      }`
    : 'Добавьте цены, чтобы увидеть сумму';
  const isAllCategories = categoryName === 'Все категории';

  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-3">
      <SummaryCard
        label={`Стоимость желаний · ${categoryName}`}
        value={totalValue}
        hint={totalHint}
        icon={Gift}
        tone="accent"
      />

      <SummaryCard
        label="Хочу купить"
        value={String(counts.wanted)}
        hint={
          counts.wanted > 0
            ? isAllCategories
              ? 'Во всех категориях'
              : 'В выбранной категории'
            : 'Список желаний пуст'
        }
        icon={Heart}
        tone="accent"
      />

      <SummaryCard
        label="Уже куплено"
        value={String(counts.purchased)}
        hint={counts.total > 0 ? `Всего карточек: ${counts.total}` : 'Покупки появятся здесь'}
        icon={Check}
        tone="success"
      />
    </div>
  );
}
