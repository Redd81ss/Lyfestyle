import { format, getISOWeek, getISOWeekYear, isValid, parse } from 'date-fns';

import type { RoutinePeriod, Task } from './types';

/** Формат даты задачи и напоминания в хранилище. */
export const TASK_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Допустимое время напоминания: 00:00–23:59. */
export const TASK_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Ключ недели ISO, например '2026-W48'. */
export const TASK_WEEK_PATTERN = /^\d{4}-W\d{2}$/;

/** Момент запланированного блока расписания: 'yyyy-MM-ddTHH:mm'. */
export const TASK_SCHEDULED_PATTERN = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

/** Разбирает 'yyyy-MM-dd' в локальную дату; null для некорректной строки. */
export function parseTaskDate(value: string): Date | null {
  if (!TASK_DATE_PATTERN.test(value)) {
    return null;
  }

  const parsed = parse(value, 'yyyy-MM-dd', new Date());
  return isValid(parsed) ? parsed : null;
}

/** Ключ даты для сравнений и React-списков. */
export function formatTaskDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/**
 * Ключ текущего периода рутины.
 * Ежедневная — календарный день, еженедельная — ISO-неделя (начинается с понедельника).
 */
export function getRoutinePeriodKey(period: RoutinePeriod, date: Date = new Date()): string {
  if (period === 'daily') {
    return formatTaskDateKey(date);
  }

  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, '0')}`;
}

/** Проверяет, что сохранённый ключ периода соответствует формату рутины. */
export function isCompletedPeriodKey(value: string, period: RoutinePeriod): boolean {
  if (period === 'daily') {
    return parseTaskDate(value) !== null;
  }

  return TASK_WEEK_PATTERN.test(value);
}

/** Выполнена ли задача сейчас: обычная — по флагу, рутина — по текущему периоду. */
export function isTaskCompleted(task: Task, now: Date = new Date()): boolean {
  if (task.routine) {
    return task.completedPeriod === getRoutinePeriodKey(task.routine, now);
  }

  return task.isDone;
}

/** Собирает локальные дату и время напоминания в один Date; null при ошибке. */
export function combineTaskDateTime(date: string, time: string): Date | null {
  const day = parseTaskDate(date);

  if (!day || !TASK_TIME_PATTERN.test(time)) {
    return null;
  }

  const [hours, minutes] = time.split(':');
  day.setHours(Number(hours), Number(minutes), 0, 0);
  return day;
}
