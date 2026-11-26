import {
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  format,
  getDaysInMonth,
  isValid,
  parse,
  startOfDay,
} from 'date-fns';
import { ru } from 'date-fns/locale';

import type { BillingPeriod, PaymentDateInfo } from './types';

/** Формат дат финансов в хранилище. */
export const FINANCE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Разбирает 'yyyy-MM-dd' в локальную дату; null для некорректной строки. */
export function parseFinanceDate(value: string): Date | null {
  if (!FINANCE_DATE_PATTERN.test(value)) {
    return null;
  }

  const parsed = parse(value, 'yyyy-MM-dd', new Date());
  return isValid(parsed) ? parsed : null;
}

export function formatFinanceDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Пример: «26 ноя 2026». */
export function formatFinanceDate(value: string): string {
  const date = parseFinanceDate(value);
  return date ? format(date, 'd MMM yyyy', { locale: ru }) : value;
}

/** Пример: «26 ноября». */
export function formatFinanceDayLong(value: string): string {
  const date = parseFinanceDate(value);
  return date ? format(date, 'd MMMM', { locale: ru }) : value;
}

/** Пример: «Ноябрь 2026». */
export function formatFinanceMonth(date: Date): string {
  const label = format(date, 'LLLL yyyy', { locale: ru });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Ключ месяца для сравнений: 'yyyy-MM'. */
export function formatFinanceMonthKey(date: Date): string {
  return format(date, 'yyyy-MM');
}

/**
 * Сдвигает дату списания на следующий период.
 * Для ежемесячных платежей сохраняется исходный день месяца: списание 31-го
 * числа после февраля вернётся на 31-е, а не останется на 28-м.
 */
export function advanceBillingDate(
  dateKey: string,
  period: BillingPeriod,
  billingDay?: number,
): string {
  const date = parseFinanceDate(dateKey);

  if (!date) {
    return dateKey;
  }

  if (period === 'monthly') {
    const next = addMonths(date, 1);
    const targetDay = Math.min(
      Math.max(billingDay ?? date.getDate(), 1),
      getDaysInMonth(next),
    );
    next.setDate(targetDay);
    return formatFinanceDateKey(next);
  }

  const next = period === 'yearly' ? addYears(date, 1) : addWeeks(date, 1);
  return formatFinanceDateKey(next);
}

/** Сколько календарных дней осталось до даты; отрицательное значение — просрочка. */
export function getDaysUntilDate(dateKey: string, now: Date = new Date()): number {
  const date = parseFinanceDate(dateKey);

  if (!date) {
    return Number.POSITIVE_INFINITY;
  }

  return differenceInCalendarDays(date, startOfDay(now));
}

/** Подсветка срочности: меньше 3 дней до списания или платёж уже просрочен. */
export function getPaymentDateInfo(dateKey: string, now: Date = new Date()): PaymentDateInfo {
  const daysLeft = getDaysUntilDate(dateKey, now);
  const isOverdue = daysLeft < 0;

  return {
    daysLeft,
    isUrgent: !isOverdue && daysLeft < 3,
    isOverdue,
  };
}

/** Подпись срока: «Сегодня», «Завтра», «Через 2 дня», «Просрочен на 3 дня». */
export function formatPaymentCountdown(daysLeft: number): string {
  if (daysLeft < 0) {
    const days = Math.abs(daysLeft);
    return `Просрочен на ${days} дн.`;
  }

  if (daysLeft === 0) {
    return 'Сегодня';
  }

  if (daysLeft === 1) {
    return 'Завтра';
  }

  return `Через ${daysLeft} дн.`;
}
