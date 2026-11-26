import { format, isValid, parse, startOfDay } from 'date-fns';

/** Формат даты события в хранилище. */
export const EVENT_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Допустимое время события: 00:00–23:59. */
export const EVENT_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** 'HH:mm' -> минуты от полуночи. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':');
  return Number.parseInt(hours ?? '0', 10) * 60 + Number.parseInt(minutes ?? '0', 10);
}

/** Минуты от полуночи -> 'HH:mm' с ограничением 00:00–23:59. */
export function fromMinutes(total: number): string {
  const clamped = Math.min(Math.max(Math.round(total), 0), 23 * 60 + 59);
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** Разбирает 'yyyy-MM-dd' в локальную дату; null для некорректной строки. */
export function parseEventDate(value: string): Date | null {
  if (!EVENT_DATE_PATTERN.test(value)) {
    return null;
  }

  const parsed = parse(value, 'yyyy-MM-dd', new Date());
  return isValid(parsed) ? parsed : null;
}

/** Собирает локальные дату и время в один Date (секунды обнуляются). */
export function combineDateAndTime(day: Date, time: string): Date {
  const date = startOfDay(day);
  date.setMinutes(toMinutes(time));
  return date;
}

/** Ключ даты для сравнений и React-списков. */
export function formatEventDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatTime(date: Date): string {
  return format(date, 'HH:mm');
}

/** Пример: «14:00–15:30». */
export function formatTimeRange(start: Date, end: Date): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}
