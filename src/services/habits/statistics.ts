import {
  addDays,
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  endOfDay,
  endOfMonth,
  isAfter,
  startOfDay,
  startOfMonth,
  subDays,
  subWeeks,
} from 'date-fns';

import { formatHabitDateKey, getHabitWeekKey, parseHabitDate, startOfHabitWeek } from './datetime';
import type { Habit, HabitEntry, HabitStats } from './types';

export interface HabitMonthProgress {
  /** Сколько дней отмечено в месяце. */
  done: number;
  /** Сколько отметок ожидалось с учётом цели и прошедших дней. */
  target: number;
  /** Процент выполнения, 0–100. */
  percent: number;
}

function getHabitEntries(entries: HabitEntry[], habitId: string): HabitEntry[] {
  return entries.filter((entry) => entry.habitId === habitId);
}

function getCompletedDates(habitEntries: HabitEntry[]): Set<string> {
  const dates = new Set<string>();

  habitEntries.forEach((entry) => {
    if (parseHabitDate(entry.date)) {
      dates.add(entry.date);
    }
  });

  return dates;
}

/**
 * Текущая серия ежедневной привычки.
 * Если сегодня ещё не отмечено, день не считается пропуском — серия продолжается вчерашним днём.
 */
function getDailyCurrentStreak(dates: Set<string>, now: Date): number {
  let cursor = startOfDay(now);

  if (!dates.has(formatHabitDateKey(cursor))) {
    cursor = subDays(cursor, 1);
  }

  let streak = 0;

  while (dates.has(formatHabitDateKey(cursor))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }

  return streak;
}

function getDailyBestStreak(dates: Set<string>): number {
  const sorted = [...dates].sort();
  let best = 0;
  let run = 0;
  let previous: Date | null = null;

  sorted.forEach((key) => {
    const date = parseHabitDate(key);

    if (!date) {
      return;
    }

    run = previous && differenceInCalendarDays(date, previous) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  });

  return best;
}

function getWeekCounts(habitEntries: HabitEntry[]): {
  counts: Map<string, number>;
  weekStarts: Map<string, Date>;
} {
  const counts = new Map<string, number>();
  const weekStarts = new Map<string, Date>();

  habitEntries.forEach((entry) => {
    const date = parseHabitDate(entry.date);

    if (!date) {
      return;
    }

    const key = getHabitWeekKey(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);

    if (!weekStarts.has(key)) {
      weekStarts.set(key, startOfHabitWeek(date));
    }
  });

  return { counts, weekStarts };
}


/** Серия недель, в которых цель «N раз в неделю» выполнена. */
function getWeeklyCurrentStreak(habit: Habit, habitEntries: HabitEntry[], now: Date): number {
  const target = habit.goal.timesPerWeek;
  const { counts } = getWeekCounts(habitEntries);
  const currentWeekKey = getHabitWeekKey(now);
  let cursor = startOfHabitWeek(now);
  let streak = 0;

  // Ограничение в 10 лет защищает от бесконечного цикла на повреждённых данных.
  for (let step = 0; step < 520; step += 1) {
    const key = getHabitWeekKey(cursor);

    if ((counts.get(key) ?? 0) >= target) {
      streak += 1;
    } else if (key !== currentWeekKey) {
      break;
    }

    cursor = subWeeks(cursor, 1);
  }

  return streak;
}

function getWeeklyBestStreak(habit: Habit, habitEntries: HabitEntry[]): number {
  const target = habit.goal.timesPerWeek;
  const { counts, weekStarts } = getWeekCounts(habitEntries);
  const metWeeks: Date[] = [];

  counts.forEach((count, key) => {
    const start = weekStarts.get(key);

    if (count >= target && start) {
      metWeeks.push(start);
    }
  });

  metWeeks.sort((left, right) => left.getTime() - right.getTime());

  let best = 0;
  let run = 0;
  let previous: Date | null = null;

  metWeeks.forEach((start) => {
    run =
      previous && differenceInCalendarWeeks(start, previous, { weekStartsOn: 1 }) === 1
        ? run + 1
        : 1;
    best = Math.max(best, run);
    previous = start;
  });

  return best;
}

/**
 * Процент выполнения за месяц.
 * Цель считается по прошедшим дням месяца и не учитывает дни до создания привычки.
 * Для цели «N раз в неделю» ожидаемое число отметок равно N за каждую начатую неделю.
 */
export function getHabitMonthProgress(
  habit: Habit,
  entries: HabitEntry[],
  month: Date = new Date(),
  now: Date = new Date(),
): HabitMonthProgress {
  const habitEntries = getHabitEntries(entries, habit.id);
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const todayEnd = endOfDay(now);

  if (isAfter(monthStart, todayEnd)) {
    return { done: 0, target: 0, percent: 0 };
  }

  const effectiveEnd = isAfter(monthEnd, todayEnd) ? todayEnd : monthEnd;
  const created = new Date(habit.createdAt);
  const createdDay = Number.isNaN(created.getTime()) ? null : startOfDay(created);
  const countingStart = createdDay && isAfter(createdDay, monthStart) ? createdDay : monthStart;

  if (isAfter(countingStart, effectiveEnd)) {
    return { done: 0, target: 0, percent: 0 };
  }

  const startKey = formatHabitDateKey(countingStart);
  const endKey = formatHabitDateKey(effectiveEnd);
  const elapsedDays = differenceInCalendarDays(effectiveEnd, countingStart) + 1;
  const done = habitEntries.reduce(
    (total, entry) => (entry.date >= startKey && entry.date <= endKey ? total + 1 : total),
    0,
  );
  const target =
    habit.goal.type === 'daily'
      ? elapsedDays
      : Math.ceil(elapsedDays / 7) * habit.goal.timesPerWeek;

  return {
    done,
    target,
    percent: target === 0 ? 0 : Math.min(100, Math.round((done / target) * 100)),
  };
}

/** Полная статистика привычки: серии, прогресс недели и месяца. */
export function calculateHabitStats(
  habit: Habit,
  entries: HabitEntry[],
  now: Date = new Date(),
): HabitStats {
  const habitEntries = getHabitEntries(entries, habit.id);
  const dates = getCompletedDates(habitEntries);
  const isDaily = habit.goal.type === 'daily';
  const currentStreak = isDaily
    ? getDailyCurrentStreak(dates, now)
    : getWeeklyCurrentStreak(habit, habitEntries, now);
  const bestStreak = Math.max(
    currentStreak,
    isDaily ? getDailyBestStreak(dates) : getWeeklyBestStreak(habit, habitEntries),
  );
  const month = getHabitMonthProgress(habit, entries, now, now);
  const weekStart = startOfHabitWeek(now);
  const weekStartKey = formatHabitDateKey(weekStart);
  const weekEndKey = formatHabitDateKey(addDays(weekStart, 6));
  const weekDone = habitEntries.reduce(
    (total, entry) =>
      entry.date >= weekStartKey && entry.date <= weekEndKey ? total + 1 : total,
    0,
  );

  return {
    currentStreak,
    bestStreak,
    streakUnit: isDaily ? 'days' : 'weeks',
    monthPercent: month.percent,
    monthDone: month.done,
    monthTarget: month.target,
    totalCompletions: habitEntries.length,
    todayDone: dates.has(formatHabitDateKey(now)),
    weekDone,
    weekTarget: isDaily ? 7 : habit.goal.timesPerWeek,
  };
}
