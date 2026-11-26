import { isSameDay } from 'date-fns';

import { formatEventDateKey, fromMinutes, toMinutes } from '@/services/schedule/datetime';
import type { ScheduleEvent, ScheduleEventInput } from '@/services/schedule/types';

const DEFAULT_START_TIME = '09:00';
const LAST_MINUTE_OF_DAY = 23 * 60 + 59;

/** Ближайший удобный слот: для сегодня — округление вверх от текущего времени. */
function defaultStartTime(date: Date): string {
  const now = new Date();

  if (!isSameDay(date, now)) {
    return DEFAULT_START_TIME;
  }

  const nextSlot = Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 30) * 30;
  return fromMinutes(Math.min(nextSlot, 22 * 60));
}

/** Значения формы для нового события на выбранный день (и, возможно, слот). */
export function buildEventInput(date: Date, startTime?: string): ScheduleEventInput {
  const start = startTime ?? defaultStartTime(date);

  return {
    title: '',
    date: formatEventDateKey(date),
    startTime: start,
    endTime: fromMinutes(Math.min(toMinutes(start) + 60, LAST_MINUTE_OF_DAY)),
    description: '',
    category: 'work',
    repeat: 'none',
    reminderMinutes: 15,
  };
}

/** Превращает сохранённое событие в значения формы. */
export function toEventInput(event: ScheduleEvent): ScheduleEventInput {
  return {
    title: event.title,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    description: event.description,
    category: event.category,
    repeat: event.repeat,
    reminderMinutes: event.reminderMinutes,
  };
}
