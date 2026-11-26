import { formatFinanceDateKey } from '@/services/finance/datetime';
import type {
  FinanceTransactionInput,
  RecurringPaymentInput,
} from '@/services/finance/types';

/** Черновик регулярного платежа для формы создания. */
export function createPaymentDraft(now: Date = new Date()): RecurringPaymentInput {
  return {
    title: '',
    amount: 0,
    currency: 'RUB',
    category: 'subscriptions',
    period: 'monthly',
    nextPaymentDate: formatFinanceDateKey(now),
    reminderDaysBefore: 2,
    reminderInSchedule: true,
    notes: '',
  };
}

/** Черновик разовой операции для формы создания. */
export function createTransactionDraft(now: Date = new Date()): FinanceTransactionInput {
  return {
    title: '',
    amount: 0,
    currency: 'RUB',
    type: 'expense',
    category: 'other',
    date: formatFinanceDateKey(now),
    notes: '',
  };
}
