import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/hooks/useToast';
import {
  sortRecurringPayments,
  sortTransactions,
} from '@/services/finance/calculations';
import {
  attachRecurringPaymentScheduleEvent,
  createFinanceTransaction,
  createRecurringPayment,
  deleteFinanceTransaction,
  deleteRecurringPayment,
  loadFinanceTransactions,
  loadRecurringPayments,
  markRecurringPaymentPaid,
  updateFinanceTransaction,
  updateRecurringPayment,
} from '@/services/finance/financeService';
import {
  createPaymentScheduleEvent,
  deletePaymentScheduleEvent,
  updatePaymentScheduleEvent,
} from '@/services/finance/scheduleSync';
import type {
  FinanceTransaction,
  FinanceTransactionInput,
  RecurringPayment,
  RecurringPaymentInput,
} from '@/services/finance/types';
import { onStorageChanged, storageAdapter } from '@/services/storage';

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface FinanceApi {
  payments: RecurringPayment[];
  transactions: FinanceTransaction[];
  isLoading: boolean;
  createPayment: (input: RecurringPaymentInput) => Promise<RecurringPayment | null>;
  updatePayment: (
    id: string,
    input: RecurringPaymentInput,
  ) => Promise<RecurringPayment | null>;
  removePayment: (payment: RecurringPayment) => Promise<boolean>;
  markPaymentPaid: (payment: RecurringPayment) => Promise<RecurringPayment | null>;
  createTransaction: (input: FinanceTransactionInput) => Promise<FinanceTransaction | null>;
  updateTransaction: (
    id: string,
    input: FinanceTransactionInput,
  ) => Promise<FinanceTransaction | null>;
  removeTransaction: (transaction: FinanceTransaction) => Promise<boolean>;
}

/** Платежи и разовые операции: хранилище, связь с расписанием и тосты об ошибках. */
export function useFinance(): FinanceApi {
  const { notify } = useToast();
  const [payments, setPayments] = useState<RecurringPayment[]>([]);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [loadedPayments, loadedTransactions] = await Promise.all([
        loadRecurringPayments(storageAdapter),
        loadFinanceTransactions(storageAdapter),
      ]);

      setPayments(sortRecurringPayments(loadedPayments));
      setTransactions(sortTransactions(loadedTransactions));
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось загрузить финансы',
        description: describeError(error, 'Попробуйте перезагрузить страницу.'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void reload();

    return onStorageChanged((detail) => {
      if (detail.reason !== 'write') {
        void reload();
      }
    });
  }, [reload]);

  /**
   * Приводит событие расписания в соответствие платежу:
   * создаёт, обновляет или удаляет связанный блок.
   */
  const syncPaymentSchedule = useCallback(
    async (payment: RecurringPayment): Promise<RecurringPayment> => {
      try {
        if (payment.reminderInSchedule) {
          if (payment.scheduleEventId) {
            try {
              await updatePaymentScheduleEvent(
                storageAdapter,
                payment.scheduleEventId,
                payment,
              );
              return payment;
            } catch {
              // Событие могли удалить вручную в «Расписании» — создаём заново.
            }
          }

          const eventId = await createPaymentScheduleEvent(storageAdapter, payment);
          const attached = await attachRecurringPaymentScheduleEvent(
            storageAdapter,
            payment.id,
            eventId,
          );

          return attached ?? payment;
        }

        if (payment.scheduleEventId) {
          await deletePaymentScheduleEvent(storageAdapter, payment.scheduleEventId);
          const detached = await attachRecurringPaymentScheduleEvent(
            storageAdapter,
            payment.id,
            null,
          );

          return detached ?? payment;
        }

        return payment;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Расписание не обновлено',
          description: describeError(
            error,
            'Платёж сохранён, но событие в расписании создать не удалось.',
          ),
        });
        return payment;
      }
    },
    [notify],
  );

  const createPayment = useCallback(
    async (input: RecurringPaymentInput): Promise<RecurringPayment | null> => {
      try {
        const created = await createRecurringPayment(storageAdapter, input);
        const synced = await syncPaymentSchedule(created);
        setPayments((current) => sortRecurringPayments([...current, synced]));
        return synced;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось создать платёж',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify, syncPaymentSchedule],
  );

  const updatePayment = useCallback(
    async (
      id: string,
      input: RecurringPaymentInput,
    ): Promise<RecurringPayment | null> => {
      try {
        const saved = await updateRecurringPayment(storageAdapter, id, input);
        const synced = await syncPaymentSchedule(saved);
        setPayments((current) =>
          sortRecurringPayments(
            current.map((payment) => (payment.id === id ? synced : payment)),
          ),
        );
        return synced;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить платёж',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify, syncPaymentSchedule],
  );

  const removePayment = useCallback(
    async (payment: RecurringPayment): Promise<boolean> => {
      try {
        const removed = await deleteRecurringPayment(storageAdapter, payment.id);

        if (!removed) {
          return false;
        }

        setPayments((current) => current.filter((item) => item.id !== payment.id));

        if (payment.scheduleEventId) {
          try {
            await deletePaymentScheduleEvent(storageAdapter, payment.scheduleEventId);
          } catch (error) {
            notify({
              variant: 'error',
              title: 'Событие в расписании осталось',
              description: describeError(
                error,
                'Платёж удалён, а связанное событие удалить не удалось.',
              ),
            });
          }
        }

        return true;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить платёж',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [notify],
  );

  const markPaymentPaid = useCallback(
    async (payment: RecurringPayment): Promise<RecurringPayment | null> => {
      try {
        const updated = await markRecurringPaymentPaid(storageAdapter, payment);
        const synced = await syncPaymentSchedule(updated);
        setPayments((current) =>
          sortRecurringPayments(
            current.map((item) => (item.id === payment.id ? synced : item)),
          ),
        );
        return synced;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось отметить оплату',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify, syncPaymentSchedule],
  );

  const createTransaction = useCallback(
    async (input: FinanceTransactionInput): Promise<FinanceTransaction | null> => {
      try {
        const created = await createFinanceTransaction(storageAdapter, input);
        setTransactions((current) => sortTransactions([...current, created]));
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось добавить операцию',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateTransaction = useCallback(
    async (
      id: string,
      input: FinanceTransactionInput,
    ): Promise<FinanceTransaction | null> => {
      try {
        const saved = await updateFinanceTransaction(storageAdapter, id, input);
        setTransactions((current) =>
          sortTransactions(
            current.map((transaction) => (transaction.id === id ? saved : transaction)),
          ),
        );
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить операцию',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const removeTransaction = useCallback(
    async (transaction: FinanceTransaction): Promise<boolean> => {
      try {
        const removed = await deleteFinanceTransaction(storageAdapter, transaction.id);

        if (removed) {
          setTransactions((current) =>
            current.filter((item) => item.id !== transaction.id),
          );
        }

        return removed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить операцию',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [notify],
  );

  return {
    payments,
    transactions,
    isLoading,
    createPayment,
    updatePayment,
    removePayment,
    markPaymentPaid,
    createTransaction,
    updateTransaction,
    removeTransaction,
  };
}
