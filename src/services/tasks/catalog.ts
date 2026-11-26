import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

import { parseTaskDate } from './datetime';
import type { RoutinePeriod, TaskPriority, TaskReminder } from './types';

export interface TaskPriorityPreset {
  id: TaskPriority;
  label: string;
  /** Пояснение для формы создания задачи. */
  hint: string;
  /** Цвет метки приоритета — кодирование данных, не тема интерфейса. */
  color: string;
  /** Меньше — важнее (для сортировки). */
  rank: number;
}

export const TASK_PRIORITIES: readonly TaskPriorityPreset[] = [
  { id: 'high', label: 'Высокий', hint: 'Сделать в первую очередь', color: '#ef4444', rank: 0 },
  { id: 'medium', label: 'Средний', hint: 'Обычная важность', color: '#f59e0b', rank: 1 },
  { id: 'low', label: 'Низкий', hint: 'Можно отложить', color: '#64748b', rank: 2 },
];

const DEFAULT_PRIORITY = TASK_PRIORITIES[1];

export function getTaskPriority(id: string): TaskPriorityPreset {
  return TASK_PRIORITIES.find((priority) => priority.id === id) ?? DEFAULT_PRIORITY;
}

export interface RoutinePeriodPreset {
  id: RoutinePeriod;
  label: string;
  /** Короткая подпись бейджа в списке. */
  shortLabel: string;
  hint: string;
}

export const ROUTINE_PERIODS: readonly RoutinePeriodPreset[] = [
  {
    id: 'daily',
    label: 'Ежедневно',
    shortLabel: 'Каждый день',
    hint: 'Сбрасывается каждую ночь в 00:00',
  },
  {
    id: 'weekly',
    label: 'Еженедельно',
    shortLabel: 'Каждую неделю',
    hint: 'Сбрасывается в понедельник в 00:00',
  },
];

const DEFAULT_ROUTINE = ROUTINE_PERIODS[0];

export function getRoutinePeriod(id: RoutinePeriod): RoutinePeriodPreset {
  return ROUTINE_PERIODS.find((period) => period.id === id) ?? DEFAULT_ROUTINE;
}

export const DEFAULT_TASK_REMINDER_TIME = '09:00';

/** Пример: «26 ноя 2026». */
export function formatTaskDeadlineDate(value: string): string {
  const date = parseTaskDate(value);
  return date ? format(date, 'd MMM yyyy', { locale: ru }) : value;
}

/** Подпись напоминания рутины с учётом периодичности. */
export function formatRoutineReminderLabel(period: RoutinePeriod, time: string): string {
  return period === 'weekly' ? `По понедельникам в ${time}` : `Ежедневно в ${time}`;
}

/** Подпись напоминания для бейджа: «26 ноя, 09:00» или «Ежедневно в 09:00». */
export function formatTaskReminderLabel(
  reminder: TaskReminder,
  routine: RoutinePeriod | null = null,
): string {
  if (reminder.mode === 'period') {
    return formatRoutineReminderLabel(routine ?? 'daily', reminder.time);
  }

  const date = parseTaskDate(reminder.date);
  const dayLabel = date ? format(date, 'd MMM', { locale: ru }) : reminder.date;

  return `${dayLabel}, ${reminder.time}`;
}
