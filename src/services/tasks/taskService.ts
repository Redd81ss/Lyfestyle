import { isRecord } from '@/lib/guards';
import { createEntityId, nowIso, Repository, storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';
import { STORAGE_KEYS } from '@/services/storage/keys';

import { getTaskPriority } from './catalog';
import {
  TASK_DATE_PATTERN,
  TASK_SCHEDULED_PATTERN,
  TASK_TIME_PATTERN,
  getRoutinePeriodKey,
  isCompletedPeriodKey,
  isTaskCompleted,
  parseTaskDate,
} from './datetime';
import type {
  RoutinePeriod,
  Task,
  TaskInput,
  TaskPriority,
  TaskReminder,
} from './types';

const ROUTINE_PERIODS: readonly RoutinePeriod[] = ['daily', 'weekly'];

function createRepository(adapter: StorageAdapter): Repository<Task> {
  return new Repository<Task>(adapter, STORAGE_KEYS.tasks);
}

function pickPriority(value: unknown): TaskPriority {
  if (typeof value === 'string') {
    const found = getTaskPriority(value);
    if (found.id === value) {
      return found.id;
    }
  }

  return 'medium';
}

function pickRoutine(value: unknown): RoutinePeriod | null {
  if (typeof value === 'string') {
    const found = ROUTINE_PERIODS.find((period) => period === value);

    if (found) {
      return found;
    }
  }

  return null;
}

function pickDate(value: unknown): string | null {
  return typeof value === 'string' && TASK_DATE_PATTERN.test(value) && parseTaskDate(value)
    ? value
    : null;
}

function pickReminder(value: unknown, routine: RoutinePeriod | null): TaskReminder | null {
  if (!isRecord(value)) {
    return null;
  }

  const time =
    typeof value.time === 'string' && TASK_TIME_PATTERN.test(value.time) ? value.time : null;

  if (!time) {
    return null;
  }

  if (routine) {
    return { mode: 'period', time };
  }

  const date = pickDate(value.date);
  return date ? { mode: 'once', date, time } : null;
}

/** Приводит произвольные данные из хранилища к валидной задаче. */
export function normalizeTask(input: unknown): Task | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';

  if (!title) {
    return null;
  }

  const routine = pickRoutine(input.routine);
  const now = nowIso();
  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : now;
  const completedPeriod =
    routine &&
    typeof input.completedPeriod === 'string' &&
    isCompletedPeriodKey(input.completedPeriod, routine)
      ? input.completedPeriod
      : null;

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    title,
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    priority: pickPriority(input.priority),
    routine,
    deadline: routine ? null : pickDate(input.deadline),
    isDone: routine ? false : input.isDone === true,
    completedPeriod,
    reminder: pickReminder(input.reminder, routine),
    completedAt:
      routine || typeof input.completedAt !== 'string' ? null : input.completedAt,
    scheduleEventId:
      typeof input.scheduleEventId === 'string' && input.scheduleEventId
        ? input.scheduleEventId
        : null,
    scheduledFor:
      typeof input.scheduledFor === 'string' && TASK_SCHEDULED_PATTERN.test(input.scheduledFor)
        ? input.scheduledFor
        : null,
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeTasks(input: unknown): Task[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const tasks: Task[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const task = normalizeTask(item);

    if (task && !seen.has(task.id)) {
      seen.add(task.id);
      tasks.push(task);
    }
  });

  return tasks;
}

/** Стабильная сортировка: невыполненные раньше, затем приоритет, дедлайн и название. */
export function sortTasks(tasks: Task[], now: Date = new Date()): Task[] {
  return [...tasks].sort((left, right) => {
    const leftDone = isTaskCompleted(left, now) ? 1 : 0;
    const rightDone = isTaskCompleted(right, now) ? 1 : 0;

    if (leftDone !== rightDone) {
      return leftDone - rightDone;
    }

    const byPriority = getTaskPriority(left.priority).rank - getTaskPriority(right.priority).rank;

    if (byPriority !== 0) {
      return byPriority;
    }

    const byDeadline = (left.deadline ?? '9999-12-31').localeCompare(
      right.deadline ?? '9999-12-31',
    );

    if (byDeadline !== 0) {
      return byDeadline;
    }

    return left.title.localeCompare(right.title, 'ru');
  });
}

/** Превращает сохранённую задачу в данные формы — удобно для частичных правок. */
export function toTaskInput(task: Task): TaskInput {
  return {
    title: task.title,
    notes: task.notes,
    priority: task.priority,
    routine: task.routine,
    deadline: task.deadline,
    isDone: task.isDone,
    completedPeriod: task.completedPeriod,
    reminder: task.reminder,
    completedAt: task.completedAt,
    scheduleEventId: task.scheduleEventId,
    scheduledFor: task.scheduledFor,
  };
}

export async function loadTasks(adapter: StorageAdapter = storageAdapter): Promise<Task[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.tasks);
  return normalizeTasks(raw);
}

export async function createTask(adapter: StorageAdapter, input: TaskInput): Promise<Task> {
  const timestamp = nowIso();
  const task = normalizeTask({
    ...input,
    id: createEntityId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!task) {
    throw new Error('Не удалось создать задачу: проверьте название.');
  }

  await createRepository(adapter).create(task);
  return task;
}

export async function updateTask(
  adapter: StorageAdapter,
  id: string,
  input: TaskInput,
): Promise<Task> {
  const repository = createRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Задача не найдена — возможно, она уже удалена.');
  }

  const updated = normalizeTask({
    ...input,
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить задачу: проверьте название.');
  }

  const saved = await repository.update(id, { ...updated, updatedAt: nowIso() });

  if (!saved) {
    throw new Error('Не удалось сохранить задачу — попробуйте ещё раз.');
  }

  return saved;
}

export async function deleteTask(adapter: StorageAdapter, id: string): Promise<boolean> {
  return createRepository(adapter).remove(id);
}

/** Собирает частичное обновление задачи без потери напоминания и связи с расписанием. */
export function withTaskChanges(task: Task, patch: Partial<TaskInput>): TaskInput {
  return { ...toTaskInput(task), ...patch };
}

/** Ключ периода, который нужно записать при отметке рутины выполненной. */
export function getTaskCompletionPeriod(task: Task, now: Date = new Date()): string | null {
  return task.routine ? getRoutinePeriodKey(task.routine, now) : null;
}
