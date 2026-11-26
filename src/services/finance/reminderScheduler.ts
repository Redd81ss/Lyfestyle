import { storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';

import { getDaysUntilDate } from './datetime';
import { loadRecurringPayments } from './financeService';
import type { RecurringPayment } from './types';

export interface FinanceReminderEvent {
  /** Ключ отправленного напоминания (для tag и защиты от повторов). */
  key: string;
  payment: RecurringPayment;
  /** Сколько дней осталось до списания; отрицательное значение — просрочка. */
  daysLeft: number;
}

export interface FinanceReminderSchedulerOptions {
  adapter?: StorageAdapter;
  onReminder: (reminder: FinanceReminderEvent) => void;
  onError?: (error: unknown) => void;
  /** Текущий момент — подменяется в тестах. */
  now?: () => Date;
  intervalMs?: number;
}

/** Период фоновой проверки финансовых напоминаний. */
export const FINANCE_REMINDER_TICK_MS = 20_000;

/** Просроченные платежи напоминаем только в течение недели. */
export const FINANCE_REMINDER_MAX_OVERDUE_DAYS = 7;

const FIRED_KEYS_STORAGE = 'lifeos:finance.fired-reminders';
const MAX_FIRED_KEYS = 400;

function readFiredKeys(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.sessionStorage.getItem(FIRED_KEYS_STORAGE);
    const parsed: unknown = raw ? JSON.parse(raw) : null;

    return Array.isArray(parsed)
      ? parsed.filter((key): key is string => typeof key === 'string')
      : [];
  } catch {
    return [];
  }
}

function persistFiredKeys(keys: string[]): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.setItem(FIRED_KEYS_STORAGE, JSON.stringify(keys));
  } catch {
    /* Приватный режим или переполненное хранилище — дедупликация остаётся в памяти. */
  }
}

/** Момент напоминания и ключ, защищающий от повторной отправки. */
function resolveReminder(
  payment: RecurringPayment,
  now: Date,
): { daysLeft: number; key: string } | null {
  const reminderDays = payment.reminderDaysBefore;

  if (reminderDays === null) {
    return null;
  }

  const daysLeft = getDaysUntilDate(payment.nextPaymentDate, now);
  const isTooEarly = daysLeft > reminderDays;
  const isTooLate = daysLeft < -FINANCE_REMINDER_MAX_OVERDUE_DAYS;

  if (isTooEarly || isTooLate) {
    return null;
  }

  return {
    daysLeft,
    key: `${payment.id}:${payment.nextPaymentDate}:${reminderDays}:${payment.updatedAt}`,
  };
}

/**
 * Фоновый планировщик напоминаний о регулярных списаниях.
 * Раз в 20 секунд читает платежи и отправляет одно уведомление на каждую
 * дату списания, когда до неё осталось не больше выбранного числа дней.
 */
export class FinanceReminderScheduler {
  private readonly adapter: StorageAdapter;
  private readonly onReminder: (reminder: FinanceReminderEvent) => void;
  private readonly onError?: (error: unknown) => void;
  private readonly now: () => Date;
  private readonly intervalMs: number;
  private readonly firedKeys: Set<string>;
  private timerId: number | null = null;
  private isChecking = false;

  constructor(options: FinanceReminderSchedulerOptions) {
    this.adapter = options.adapter ?? storageAdapter;
    this.onReminder = options.onReminder;
    this.onError = options.onError;
    this.now = options.now ?? (() => new Date());
    this.intervalMs = options.intervalMs ?? FINANCE_REMINDER_TICK_MS;
    this.firedKeys = new Set(readFiredKeys());
  }

  get isRunning(): boolean {
    return this.timerId !== null;
  }

  start(): void {
    if (this.timerId !== null || typeof window === 'undefined') {
      return;
    }

    void this.check();
    this.timerId = window.setInterval(() => {
      void this.check();
    }, this.intervalMs);
  }

  stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /** Немедленная проверка — например, после сохранения платежа. */
  async check(): Promise<void> {
    if (this.isChecking) {
      return;
    }

    this.isChecking = true;

    try {
      const now = this.now();
      const payments = await loadRecurringPayments(this.adapter);

      payments.forEach((payment) => {
        const moment = resolveReminder(payment, now);

        if (!moment || this.firedKeys.has(moment.key)) {
          return;
        }

        this.rememberFiredKey(moment.key);
        this.onReminder({ key: moment.key, payment, daysLeft: moment.daysLeft });
      });
    } catch (error) {
      this.onError?.(error);
    } finally {
      this.isChecking = false;
    }
  }

  private rememberFiredKey(key: string): void {
    this.firedKeys.add(key);

    if (this.firedKeys.size > MAX_FIRED_KEYS) {
      const keys = [...this.firedKeys].slice(-MAX_FIRED_KEYS);
      this.firedKeys.clear();
      keys.forEach((item) => this.firedKeys.add(item));
    }

    persistFiredKeys([...this.firedKeys]);
  }
}
