import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

import { HABIT_COLORS, HABIT_ICONS } from '@/services/habits/catalog';
import { formatHabitDateKey } from '@/services/habits/datetime';
import type { Habit, HabitEntry, HabitInput } from '@/services/habits/types';

/** Черновик привычки для формы создания. */
export function createHabitDraft(): HabitInput {
  return {
    title: '',
    icon: HABIT_ICONS[0].id,
    color: HABIT_COLORS[0].id,
    goal: { type: 'daily', timesPerWeek: 7 },
    reminderTime: null,
  };
}

export interface TodayHabitProgress {
  done: number;
  total: number;
  percent: number;
}

/** Сколько привычек уже отмечено сегодня — для бейджа в шапке. */
export function getTodayHabitProgress(
  habits: Habit[],
  entries: HabitEntry[],
  now: Date = new Date(),
): TodayHabitProgress {
  const todayKey = formatHabitDateKey(now);
  const doneIds = new Set(
    entries.filter((entry) => entry.date === todayKey).map((entry) => entry.habitId),
  );
  const total = habits.length;
  const done = habits.reduce((count, habit) => (doneIds.has(habit.id) ? count + 1 : count), 0);

  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** Пример: «26 окт — 1 ноя 2026». */
export function formatHabitWeekRange(days: Date[]): string {
  const first = days[0];
  const last = days[days.length - 1];

  if (!first || !last) {
    return '';
  }

  if (first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear()) {
    return `${format(first, 'd', { locale: ru })}–${format(last, 'd MMM yyyy', { locale: ru })}`;
  }

  return `${format(first, 'd MMM', { locale: ru })} — ${format(last, 'd MMM yyyy', { locale: ru })}`;
}

/** Пример: «Ноябрь 2026». */
export function formatHabitMonthTitle(month: Date): string {
  const label = format(month, 'LLLL yyyy', { locale: ru });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Пример: «26 ноября». */
export function formatHabitDayTitle(day: Date): string {
  return format(day, 'd MMMM', { locale: ru });
}

/** Подпись дня недели в матрице: «пн». */
export function formatHabitWeekdayShort(day: Date): string {
  return format(day, 'EEEEEE', { locale: ru });
}
