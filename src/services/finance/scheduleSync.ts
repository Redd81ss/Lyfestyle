import {
  createScheduleEvent,
  deleteScheduleEvent,
  updateScheduleEvent,
} from '@/services/schedule/scheduleService';
import type { ScheduleEventInput } from '@/services/schedule/types';
import type { StorageAdapter } from '@/services/storage';

import { formatMoney, getBillingPeriod, getFinanceCategory } from './catalog';
import type { RecurringPayment } from './types';

const PAYMENT_EVENT_START = '09:00';
const PAYMENT_EVENT_END = '09:30';

/** Событие расписания, создаваемое для регулярного платежа. */
export function buildPaymentScheduleEventInput(payment: RecurringPayment): ScheduleEventInput {
  const category = getFinanceCategory(payment.category);
  const period = getBillingPeriod(payment.period);
  const details = [
    formatMoney(payment.amount, payment.currency),
    category.label,
    period.label,
  ];

  if (payment.notes) {
    details.push(payment.notes);
  }

  return {
    title: `Списание: ${payment.title}`,
    date: payment.nextPaymentDate,
    startTime: PAYMENT_EVENT_START,
    endTime: PAYMENT_EVENT_END,
    description: details.join(' · '),
    category: 'personal',
    // Один блок на ближайшее списание: после «Оплачено» дата сдвигается,
    // поэтому повторение не нужно и не создаёт лишних вхождений.
    repeat: 'none',
    // Уведомление рассчитывает финансы (за 0–3 дня), поэтому у события
    // расписания нет второго таймера — дубли не появляются.
    reminderMinutes: null,
  };
}

/** Создаёт событие-напоминание и возвращает его id. */
export async function createPaymentScheduleEvent(
  adapter: StorageAdapter,
  payment: RecurringPayment,
): Promise<string> {
  const event = await createScheduleEvent(adapter, buildPaymentScheduleEventInput(payment));
  return event.id;
}

/** Обновляет связанное событие: дата, сумма, периодичность и описание. */
export async function updatePaymentScheduleEvent(
  adapter: StorageAdapter,
  eventId: string,
  payment: RecurringPayment,
): Promise<void> {
  await updateScheduleEvent(adapter, eventId, buildPaymentScheduleEventInput(payment));
}

/** Удаляет связанное событие расписания. */
export async function deletePaymentScheduleEvent(
  adapter: StorageAdapter,
  eventId: string,
): Promise<void> {
  await deleteScheduleEvent(adapter, eventId);
}
