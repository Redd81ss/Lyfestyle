import { ArrowDownRight, ArrowUpRight, Pencil, Receipt, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { formatMoney, getFinanceCategory } from '@/services/finance/catalog';
import { formatFinanceDate } from '@/services/finance/datetime';
import type { FinanceTransaction } from '@/services/finance/types';

export interface TransactionHandlers {
  onEdit: (transaction: FinanceTransaction) => void;
  onDelete: (transaction: FinanceTransaction) => void;
}

interface TransactionListProps extends TransactionHandlers {
  transactions: FinanceTransaction[];
  onCreate: () => void;
}

/** Список разовых операций выбранного месяца. */
export function TransactionList({
  transactions,
  onCreate,
  onEdit,
  onDelete,
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="px-4 py-8">
        <EmptyState
          icon={Receipt}
          title="Операций за этот месяц нет"
          description="Добавьте разовый расход или доход — ниже появится аналитика по категориям."
          action={
            <Button variant="primary" size="sm" icon={Receipt} onClick={onCreate}>
              Добавить операцию
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ul className="app-divide">
      {transactions.map((transaction) => {
        const category = getFinanceCategory(transaction.category);
        const isIncome = transaction.type === 'income';
        const Icon = isIncome ? ArrowUpRight : ArrowDownRight;

        return (
          <li key={transaction.id} className="app-row-pad app-section-pad">
            <div className="flex items-start gap-2.5">
              <span
                className={cn(
                  'mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg',
                  isIncome ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
                )}
                aria-hidden
              >
                <Icon size={15} strokeWidth={2.2} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-[13.5px] leading-snug font-medium text-ink">
                    {transaction.title}
                  </h3>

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
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink-muted">
                  <span>{formatFinanceDate(transaction.date)}</span>
                  <span aria-hidden>·</span>
                  <span>{isIncome ? 'Доход' : 'Расход'}</span>
                </div>

                {transaction.notes ? (
                  <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-ink-muted">
                    {transaction.notes}
                  </p>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <p
                  className={cn(
                    'text-[14px] leading-tight font-semibold whitespace-nowrap',
                    isIncome ? 'text-success' : 'text-danger',
                  )}
                >
                  {isIncome ? '+' : '−'}
                  {formatMoney(transaction.amount, transaction.currency)}
                </p>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onEdit(transaction)}
                    aria-label={`Изменить «${transaction.title}»`}
                    title="Редактировать"
                    className="grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                  >
                    <Pencil size={13} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(transaction)}
                    aria-label={`Удалить «${transaction.title}»`}
                    title="Удалить"
                    className="grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 size={13} aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
