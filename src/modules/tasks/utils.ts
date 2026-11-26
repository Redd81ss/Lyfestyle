import { differenceInCalendarDays, format, startOfDay } from 'date-fns';
import { ru } from 'date-fns/locale';

import { pluralize } from '@/lib/format';
import { fromMinutes, toMinutes } from '@/services/schedule/datetime';
import type { ReminderMinutes, ScheduleCategoryId } from '@/services/schedule/types';
import { formatTaskDeadlineDate, getTaskPriority } from '@/services/tasks/catalog';
import { formatTaskDateKey, isTaskCompleted, parseTaskDate } from '@/services/tasks/datetime';
import type { GoalInput, RoutinePeriod, Task, TaskInput } from '@/services/tasks/types';

const LAST_MINUTE_OF_DAY = 23 * 60 + 59;
const DEFAULT_START_TIME = '09:00';

export type DeadlineTone = 'neutral' | 'warning' | 'danger';

export interface DeadlineInfo {
  text: string;
  tone: DeadlineTone;
}

/** Черновик задачи для формы создания. */
export function createTaskDraft(routine: RoutinePeriod | null): TaskInput {
  return {
    title: '',
    notes: '',
    priority: 'medium',
    routine,
    deadline: null,
    isDone: false,
    completedPeriod: null,
    reminder: null,
    completedAt: null,
    scheduleEventId: null,
    scheduledFor: null,
  };
}

/** Черновик цели для формы создания. */
export function createGoalDraft(): GoalInput {
  return {
    title: '',
    description: '',
    deadline: null,
    steps: [],
  };
}

/** Человекочитаемый дедлайн: «Сегодня», «Завтра», «Просрочено на 2 дня». */
export function getDeadlineInfo(deadline: string | null, now: Date = new Date()): DeadlineInfo | null {
  if (!deadline) {
    return null;
  }

  const date = parseTaskDate(deadline);

  if (!date) {
    return null;
  }

  const diff = differenceInCalendarDays(date, startOfDay(now));

  if (diff < 0) {
    const days = Math.abs(diff);

    return {
      text: days === 1 ? 'Просрочено вчера' : `Просрочено на ${days} ${pluralize(days, 'день', 'дня', 'дней')}`,
      tone: 'danger',
    };
  }

  if (diff === 0) {
    return { text: 'Дедлайн сегодня', tone: 'warning' };
  }

  if (diff === 1) {
    return { text: 'Дедлайн завтра', tone: 'warning' };
  }

  return {
    text: `До ${format(date, 'd MMM', { locale: ru })}`,
    tone: diff <= 3 ? 'warning' : 'neutral',
  };
}

/** Подпись запланированного блока: «26 ноя, 14:00». */
export function formatScheduledMoment(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const [dateKey, time] = value.split('T');

  if (!dateKey || !time) {
    return null;
  }

  const date = parseTaskDate(dateKey);

  if (!date) {
    return null;
  }

  return `${format(date, 'd MMM', { locale: ru })}, ${time}`;
}

/** Прогресс выполненных рутин за текущий период. */
export function getRoutineProgress(
  routines: Task[],
  now: Date = new Date(),
): { total: number; done: number; percent: number } {
  const total = routines.length;
  const done = routines.filter((routine) => isTaskCompleted(routine, now)).length;

  return { total, done, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

function defaultStartTime(dateKey: string, now: Date): string {
  if (dateKey !== formatTaskDateKey(now)) {
    return DEFAULT_START_TIME;
  }

  const nextSlot = Math.ceil((now.getHours() * 60 + now.getMinutes() + 15) / 30) * 30;
  return fromMinutes(Math.min(nextSlot, 22 * 60));
}

export interface TaskScheduleDraft {
  /** Дата блока, 'yyyy-MM-dd'. */
  date: string;
  startTime: string;
  endTime: string;
  category: ScheduleCategoryId;
  reminderMinutes: ReminderMinutes | null;
}

/** Значения формы «Запланировать в расписание» с удобными умолчаниями. */
export function buildTaskScheduleDraft(task: Task, now: Date = new Date()): TaskScheduleDraft {
  const todayKey = formatTaskDateKey(now);
  const date = task.deadline && task.deadline >= todayKey ? task.deadline : todayKey;
  const startTime = defaultStartTime(date, now);

  return {
    date,
    startTime,
    endTime: fromMinutes(Math.min(toMinutes(startTime) + 60, LAST_MINUTE_OF_DAY)),
    category: 'personal',
    reminderMinutes: 15,
  };
}

/** Описание блока расписания, созданного из задачи. */
export function buildTaskScheduleDescription(task: Task): string {
  const priority = getTaskPriority(task.priority);
  const parts: string[] = [];

  if (task.notes) {
    parts.push(task.notes);
  }

  parts.push(`Приоритет: ${priority.label.toLowerCase()}`);

  if (task.deadline) {
    parts.push(`Дедлайн: ${formatTaskDeadlineDate(task.deadline)}`);
  }

  return parts.join(' · ');
}
