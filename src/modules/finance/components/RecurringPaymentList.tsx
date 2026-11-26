import { Wallet } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import type { RecurringPayment } from '@/services/finance/types';

import { RecurringPaymentItem, type RecurringPaymentHandlers } from './RecurringPaymentItem';

interface RecurringPaymentListProps extends RecurringPaymentHandlers {
  payments: RecurringPayment[];
  now: Date;
  processingId: string | null;
  onCreate: () => void;
}

/** Список регулярных платежей или пустое состояние. */
export function RecurringPaymentList({
  payments,
  now,
  processingId,
  onCreate,
  onEdit,
  onDelete,
  onMarkPaid,
}: RecurringPaymentListProps) {
  if (payments.length === 0) {
    return (
      <div className="px-4 py-8">
        <EmptyState
          icon={Wallet}
          title="Регулярных платежей пока нет"
          description="Добавьте подписку, аренду или кредит — приложение посчитает траты за месяц и год и напомнит о списании."
          action={
            <Button variant="primary" size="sm" icon={Wallet} onClick={onCreate}>
              Добавить платёж
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ul className="app-divide">
      {payments.map((payment) => (
        <RecurringPaymentItem
          key={payment.id}
          payment={payment}
          now={now}
          isProcessing={processingId === payment.id}
          onEdit={onEdit}
          onDelete={onDelete}
          onMarkPaid={onMarkPaid}
        />
      ))}
    </ul>
  );
}
