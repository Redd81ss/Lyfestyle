import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getISOWeek,
  getISOWeekYear,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

/** Формат даты отметки привычки в хранилище. */
export const HABIT_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Допустимое время напоминания: 00:00–23:59. */
export const HABIT_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Разбирает 'yyyy-MM-dd' в локальную дату; null для некорректной строки. */
export function parseHabitDate(value: string): Date | null {
  if (!HABIT_DATE_PATTERN.test(value)) {
    return null;
  }

  const parsed = parse(value, 'yyyy-MM-dd', new Date());
  return isValid(parsed) ? parsed : null;
}

/** Ключ даты для сравнений, хранилища и React-списков. */
export function formatHabitDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Начало недели привычек — всегда понедельник. */
export function startOfHabitWeek(date: Date): Date {
  return startOfWeek(date, { weekStartsOn: 1 });
}

/** Семь дней недели, начиная с переданного понедельника. */
export function getHabitWeekDates(weekStart: Date): Date[] {
  return eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });
}

/**
 * Колонки heatmap месяца: по неделям с понедельника по воскресенье.
 * Дни соседних месяцев остаются null и рисуются пустыми ячейками.
 */
export function getHabitMonthColumns(month: Date): (Date | null)[][] {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const columns: (Date | null)[][] = [];

  for (let index = 0; index < days.length; index += 7) {
    columns.push(
      days.slice(index, index + 7).map((day) =>
        day.getMonth() === monthStart.getMonth() && day.getFullYear() === monthStart.getFullYear()
          ? day
          : null,
      ),
    );
  }

  return columns;
}

/** День ещё не наступил — отметку ставить нельзя. */
export function isFutureHabitDay(day: Date, now: Date = new Date()): boolean {
  return differenceInCalendarDays(day, now) > 0;
}

/** Ключ ISO-недели, например '2026-W48'. */
export function getHabitWeekKey(date: Date): string {
  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, '0')}`;
}

/** Собирает локальные дату и время напоминания в один Date; null при ошибке. */
export function combineHabitDateTime(date: string, time: string): Date | null {
  const day = parseHabitDate(date);

  if (!day || !HABIT_TIME_PATTERN.test(time)) {
    return null;
  }

  const [hours, minutes] = time.split(':');
  day.setHours(Number(hours), Number(minutes), 0, 0);
  return day;
}
