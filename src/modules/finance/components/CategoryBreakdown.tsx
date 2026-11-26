import { ChartPie } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { formatMoney, getFinanceCategory } from '@/services/finance/catalog';
import type { CategoryExpenseTotal, FinanceCurrencyId } from '@/services/finance/types';

interface CategoryBreakdownProps {
  breakdown: CategoryExpenseTotal[];
  currency: FinanceCurrencyId;
}

/** График расходов месяца по категориям: горизонтальные полосы и доли. */
export function CategoryBreakdown({ breakdown, currency }: CategoryBreakdownProps) {
  const total = breakdown.reduce((sum, item) => sum + item.amount, 0);

  return (
    <Card className="app-card-pad">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"
            aria-hidden
          >
            <ChartPie size={16} strokeWidth={2} />
          </span>
          <div>
            <h3 className="text-[13px] font-medium text-ink">Расходы по категориям</h3>
            <p className="text-[11px] leading-snug text-ink-muted">
              Разовые траты выбранного месяца
            </p>
          </div>
        </div>

        <p className="shrink-0 text-right text-[13px] font-semibold text-ink">
          {formatMoney(total, currency)}
        </p>
      </div>

      {breakdown.length === 0 ? (
        <p className="mt-4 text-[12.5px] text-ink-muted">
          В этом месяце расходов нет — добавьте операцию, и график появится автоматически.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {breakdown.map((item) => {
            const category = getFinanceCategory(item.category);

            return (
              <li key={item.category}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-soft">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                      aria-hidden
                    />
                    <span className="truncate">{category.label}</span>
                  </span>
                  <span className="shrink-0 text-[12px] font-medium text-ink">
                    {formatMoney(item.amount, currency)}
                    <span className="ml-1.5 text-[11px] font-normal text-ink-muted">
                      {item.percent}%
                    </span>
                  </span>
                </div>

                <div
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle"
                  role="presentation"
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(item.percent, 2)}%`,
                      backgroundColor: category.color,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
