import { getDaysUntilDate } from '@/services/finance/datetime';
import type { RecurringPayment } from '@/services/finance/types';
import { formatHabitDateKey } from '@/services/habits/datetime';
import type { Habit, HabitEntry } from '@/services/habits/types';
import { getOccurrencesForDay } from '@/services/schedule/occurrences';
import type { ScheduleEvent, ScheduleOccurrence } from '@/services/schedule/types';
import { isTaskCompleted } from '@/services/tasks/datetime';
import type { Task } from '@/services/tasks/types';

/** Сколько ближайших событий показываем в виджете расписания. */
export const SCHEDULE_WIDGET_LIMIT = 4;

/** Сколько пунктов фокуса показываем в виджете задач. */
export const FOCUS_WIDGET_LIMIT = 8;

/** Горизонт виджета списаний — неделя, как у планировщика напоминаний. */
export const PAYMENTS_WINDOW_DAYS = 7;

/** Сколько платежей показываем в виджете списаний. */
export const PAYMENTS_WIDGET_LIMIT = 5;

/** Все вхождения событий на сегодняшний день. */
export function getTodayOccurrences(events: ScheduleEvent[], now: Date): ScheduleOccurrence[] {
  return getOccurrencesForDay(events, now);
}

/** Ближайшие события: идущие сейчас и ещё не завершившиеся. */
export function getUpcomingOccurrences(
  events: ScheduleEvent[],
  now: Date,
  limit: number = SCHEDULE_WIDGET_LIMIT,
): ScheduleOccurrence[] {
  return getTodayOccurrences(events, now)
    .filter((occurrence) => occurrence.end.getTime() > now.getTime())
    .slice(0, limit);
}

export type FocusTaskKind = 'routine' | 'priority';

export interface FocusTask {
  task: Task;
  kind: FocusTaskKind;
}

/**
 * Пункты фокуса дня: незакрытые рутины и задачи с высоким приоритетом.
 * Рутины идут первыми (ежедневные раньше еженедельных), затем задачи по дедлайну.
 */
function collectFocusTasks(tasks: Task[], now: Date): FocusTask[] {
  const routines = tasks
    .filter((task) => task.routine !== null && !isTaskCompleted(task, now))
    .sort((left, right) => {
      if (left.routine !== right.routine) {
        return left.routine === 'daily' ? -1 : 1;
      }

      return left.title.localeCompare(right.title, 'ru');
    })
    .map((task) => ({ task, kind: 'routine' as const }));

  const priorities = tasks
    .filter(
      (task) => task.routine === null && task.priority === 'high' && !isTaskCompleted(task, now),
    )
    .sort(
      (left, right) =>
        (left.deadline ?? '9999-12-31').localeCompare(right.deadline ?? '9999-12-31') ||
        left.title.localeCompare(right.title, 'ru'),
    )
    .map((task) => ({ task, kind: 'priority' as const }));

  return [...routines, ...priorities];
}

/** Пункты фокуса с ограничением для виджета. */
export function getFocusTasks(
  tasks: Task[],
  now: Date,
  limit: number = FOCUS_WIDGET_LIMIT,
): FocusTask[] {
  return collectFocusTasks(tasks, now).slice(0, limit);
}

/** Полное количество пунктов фокуса — для сводки в приветствии. */
export function getFocusTaskCount(tasks: Task[], now: Date): number {
  return collectFocusTasks(tasks, now).length;
}

export interface HabitTodayState {
  habit: Habit;
  done: boolean;
}

/** Все привычки с отметкой за сегодня. */
export function getTodayHabitStates(
  habits: Habit[],
  entries: HabitEntry[],
  now: Date,
): HabitTodayState[] {
  const todayKey = formatHabitDateKey(now);
  const doneIds = new Set(
    entries.filter((entry) => entry.date === todayKey).map((entry) => entry.habitId),
  );

  return habits.map((habit) => ({ habit, done: doneIds.has(habit.id) }));
}

export interface HabitTodayProgress {
  done: number;
  total: number;
  percent: number;
}

/** Прогресс чек-листа привычек за сегодня. */
export function getHabitTodayProgress(states: HabitTodayState[]): HabitTodayProgress {
  const total = states.length;
  const done = states.reduce((count, state) => (state.done ? count + 1 : count), 0);

  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export interface UpcomingPayment {
  payment: RecurringPayment;
  /** Отрицательное значение — платёж просрочен. */
  daysLeft: number;
}

/**
 * Регулярные платежи на ближайшую неделю.
 * Просроченные платежи тоже попадают в список: о них важно помнить,
 * а планировщик напоминаний считает их актуальными в том же окне.
 */
export function getUpcomingPayments(
  payments: RecurringPayment[],
  now: Date,
  windowDays: number = PAYMENTS_WINDOW_DAYS,
): UpcomingPayment[] {
  return payments
    .map((payment) => ({ payment, daysLeft: getDaysUntilDate(payment.nextPaymentDate, now) }))
    .filter(({ daysLeft }) => daysLeft <= windowDays && daysLeft >= -windowDays)
    .sort(
      (left, right) =>
        left.daysLeft - right.daysLeft ||
        left.payment.title.localeCompare(right.payment.title, 'ru'),
    );
}
