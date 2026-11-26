import { isRecord } from '@/lib/guards';
import { createEntityId, nowIso, Repository, storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';
import { STORAGE_KEYS } from '@/services/storage/keys';

import {
  BILLING_PERIODS,
  FINANCE_CURRENCIES,
  EXPENSE_CATEGORY_OPTIONS,
  resolveTransactionCategory,
} from './catalog';
import { advanceBillingDate, parseFinanceDate } from './datetime';
import type {
  BillingPeriod,
  ExpenseCategoryId,
  FinanceCurrencyId,
  FinanceTransaction,
  FinanceTransactionInput,
  FinanceTransactionType,
  PaymentReminderDays,
  RecurringPayment,
  RecurringPaymentInput,
  TransactionCategoryId,
} from './types';

const REMINDER_DAYS: readonly PaymentReminderDays[] = [0, 1, 2, 3];
const TRANSACTION_TYPES: readonly FinanceTransactionType[] = ['expense', 'income'];

function createPaymentRepository(adapter: StorageAdapter): Repository<RecurringPayment> {
  return new Repository<RecurringPayment>(adapter, STORAGE_KEYS.financeSubscriptions);
}

function createTransactionRepository(adapter: StorageAdapter): Repository<FinanceTransaction> {
  return new Repository<FinanceTransaction>(adapter, STORAGE_KEYS.financeTransactions);
}

function pickAmount(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function pickCurrency(value: unknown): FinanceCurrencyId {
  if (typeof value === 'string') {
    const found = FINANCE_CURRENCIES.find((currency) => currency.id === value);

    if (found) {
      return found.id;
    }
  }

  return FINANCE_CURRENCIES[0].id;
}

function pickExpenseCategory(value: unknown): ExpenseCategoryId {
  if (typeof value === 'string') {
    const found = EXPENSE_CATEGORY_OPTIONS.find((category) => category.id === value);

    if (found) {
      return found.id as ExpenseCategoryId;
    }
  }

  return 'other';
}

function pickBillingPeriod(value: unknown): BillingPeriod {
  if (typeof value === 'string') {
    const found = BILLING_PERIODS.find((period) => period.id === value);

    if (found) {
      return found.id;
    }
  }

  return 'monthly';
}

function pickReminderDays(value: unknown): PaymentReminderDays | null {
  if (typeof value === 'number') {
    return REMINDER_DAYS.find((days) => days === value) ?? null;
  }

  return null;
}

function pickDate(value: unknown): string | null {
  return typeof value === 'string' && parseFinanceDate(value) ? value : null;
}

/** День месяца для якоря списания: 1–31, по умолчанию — из даты. */
function pickBillingDay(value: unknown, dateKey: string): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 31) {
    return value;
  }

  return parseFinanceDate(dateKey)?.getDate() ?? 1;
}

/** Приводит произвольные данные из хранилища к валидному регулярному платежу. */
export function normalizeRecurringPayment(input: unknown): RecurringPayment | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const amount = pickAmount(input.amount);
  const nextPaymentDate = pickDate(input.nextPaymentDate);

  if (!title || amount === null || !nextPaymentDate) {
    return null;
  }

  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : nowIso();

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    title,
    amount,
    currency: pickCurrency(input.currency),
    category: pickExpenseCategory(input.category),
    period: pickBillingPeriod(input.period),
    nextPaymentDate,
    billingDay: pickBillingDay(input.billingDay, nextPaymentDate),
    reminderDaysBefore: pickReminderDays(input.reminderDaysBefore),
    reminderInSchedule: input.reminderInSchedule === true,
    scheduleEventId:
      typeof input.scheduleEventId === 'string' && input.scheduleEventId
        ? input.scheduleEventId
        : null,
    lastPaidAt: typeof input.lastPaidAt === 'string' ? input.lastPaidAt : null,
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeRecurringPayments(input: unknown): RecurringPayment[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const payments: RecurringPayment[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const payment = normalizeRecurringPayment(item);

    if (payment && !seen.has(payment.id)) {
      seen.add(payment.id);
      payments.push(payment);
    }
  });

  return payments;
}

function pickTransactionType(value: unknown): FinanceTransactionType {
  if (typeof value === 'string') {
    const found = TRANSACTION_TYPES.find((type) => type === value);

    if (found) {
      return found;
    }
  }

  return 'expense';
}

/** Приводит произвольные данные к валидной разовой операции. */
export function normalizeFinanceTransaction(input: unknown): FinanceTransaction | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const amount = pickAmount(input.amount);
  const date = pickDate(input.date);

  if (!title || amount === null || !date) {
    return null;
  }

  const type = pickTransactionType(input.type);
  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : nowIso();

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    title,
    amount,
    currency: pickCurrency(input.currency),
    type,
    category: resolveTransactionCategory(
      typeof input.category === 'string' ? input.category : '',
      type,
    ) as TransactionCategoryId,
    date,
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeFinanceTransactions(input: unknown): FinanceTransaction[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const transactions: FinanceTransaction[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const transaction = normalizeFinanceTransaction(item);

    if (transaction && !seen.has(transaction.id)) {
      seen.add(transaction.id);
      transactions.push(transaction);
    }
  });

  return transactions;
}

/** Поля формы регулярного платежа. */
export function toRecurringPaymentInput(payment: RecurringPayment): RecurringPaymentInput {
  return {
    title: payment.title,
    amount: payment.amount,
    currency: payment.currency,
    category: payment.category,
    period: payment.period,
    nextPaymentDate: payment.nextPaymentDate,
    reminderDaysBefore: payment.reminderDaysBefore,
    reminderInSchedule: payment.reminderInSchedule,
    notes: payment.notes,
  };
}

/** Поля формы разовой операции. */
export function toFinanceTransactionInput(
  transaction: FinanceTransaction,
): FinanceTransactionInput {
  return {
    title: transaction.title,
    amount: transaction.amount,
    currency: transaction.currency,
    type: transaction.type,
    category: transaction.category,
    date: transaction.date,
    notes: transaction.notes,
  };
}

export async function loadRecurringPayments(
  adapter: StorageAdapter = storageAdapter,
): Promise<RecurringPayment[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.financeSubscriptions);
  return normalizeRecurringPayments(raw);
}

export async function loadFinanceTransactions(
  adapter: StorageAdapter = storageAdapter,
): Promise<FinanceTransaction[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.financeTransactions);
  return normalizeFinanceTransactions(raw);
}

export async function createRecurringPayment(
  adapter: StorageAdapter,
  input: RecurringPaymentInput,
): Promise<RecurringPayment> {
  const timestamp = nowIso();
  const payment = normalizeRecurringPayment({
    ...input,
    id: createEntityId(),
    scheduleEventId: null,
    lastPaidAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!payment) {
    throw new Error('Не удалось создать платёж: проверьте название, сумму и дату.');
  }

  await createPaymentRepository(adapter).create(payment);
  return payment;
}

export async function updateRecurringPayment(
  adapter: StorageAdapter,
  id: string,
  input: RecurringPaymentInput,
): Promise<RecurringPayment> {
  const repository = createPaymentRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Платёж не найден — возможно, он уже удалён.');
  }

  const updated = normalizeRecurringPayment({
    ...current,
    ...input,
    // При смене даты пользователь задаёт новый день списания,
    // при правке других полей якорь (например, 31-е) сохраняется.
    billingDay:
      input.nextPaymentDate === current.nextPaymentDate
        ? current.billingDay
        : (parseFinanceDate(input.nextPaymentDate)?.getDate() ?? current.billingDay),
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить платёж: проверьте название, сумму и дату.');
  }

  const saved = await repository.update(id, updated);

  if (!saved) {
    throw new Error('Не удалось сохранить платёж — попробуйте ещё раз.');
  }

  return saved;
}

export async function deleteRecurringPayment(
  adapter: StorageAdapter,
  id: string,
): Promise<boolean> {
  return createPaymentRepository(adapter).remove(id);
}

/** Запоминает блок расписания, созданный для платежа. */
export async function attachRecurringPaymentScheduleEvent(
  adapter: StorageAdapter,
  id: string,
  scheduleEventId: string | null,
): Promise<RecurringPayment | null> {
  return createPaymentRepository(adapter).update(id, { scheduleEventId });
}

/** Отмечает платёж оплаченным и переносит дату на следующий период. */
export async function markRecurringPaymentPaid(
  adapter: StorageAdapter,
  payment: RecurringPayment,
  now: Date = new Date(),
): Promise<RecurringPayment> {
  const nextPaymentDate = advanceBillingDate(
    payment.nextPaymentDate,
    payment.period,
    payment.billingDay,
  );
  const updated = normalizeRecurringPayment({
    ...payment,
    nextPaymentDate,
    lastPaidAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });

  if (!updated) {
    throw new Error('Не удалось обновить дату платежа.');
  }

  const saved = await createPaymentRepository(adapter).update(payment.id, updated);

  if (!saved) {
    throw new Error('Платёж не найден — возможно, он уже удалён.');
  }

  return saved;
}

export async function createFinanceTransaction(
  adapter: StorageAdapter,
  input: FinanceTransactionInput,
): Promise<FinanceTransaction> {
  const timestamp = nowIso();
  const transaction = normalizeFinanceTransaction({
    ...input,
    id: createEntityId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!transaction) {
    throw new Error('Не удалось добавить операцию: проверьте название, сумму и дату.');
  }

  await createTransactionRepository(adapter).create(transaction);
  return transaction;
}

export async function updateFinanceTransaction(
  adapter: StorageAdapter,
  id: string,
  input: FinanceTransactionInput,
): Promise<FinanceTransaction> {
  const repository = createTransactionRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Операция не найдена — возможно, она уже удалена.');
  }

  const updated = normalizeFinanceTransaction({
    ...input,
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить операцию: проверьте название, сумму и дату.');
  }

  const saved = await repository.update(id, updated);

  if (!saved) {
    throw new Error('Не удалось сохранить операцию — попробуйте ещё раз.');
  }

  return saved;
}

export async function deleteFinanceTransaction(
  adapter: StorageAdapter,
  id: string,
): Promise<boolean> {
  return createTransactionRepository(adapter).remove(id);
}
