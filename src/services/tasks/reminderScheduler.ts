import { startOfDay, startOfWeek } from 'date-fns';

import { storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';

import {
  combineTaskDateTime,
  formatTaskDateKey,
  getRoutinePeriodKey,
  isTaskCompleted,
} from './datetime';
import { loadTasks } from './taskService';
import type { Task } from './types';

export interface TaskReminderEvent {
  /** Ключ отправленного напоминания (для tag и защиты от повторов). */
  key: string;
  task: Task;
  dueAt: Date;
}

export interface TaskReminderSchedulerOptions {
  adapter?: StorageAdapter;
  onReminder: (reminder: TaskReminderEvent) => void;
  onError?: (error: unknown) => void;
  /** Текущий момент — подменяется в тестах. */
  now?: () => Date;
  intervalMs?: number;
}

/** Период фоновой проверки напоминаний задач. */
export const TASK_REMINDER_TICK_MS = 20_000;

/** Просроченное напоминание ещё показываем, если таймер задержался. */
export const TASK_REMINDER_GRACE_MS = 2 * 60_000;

const FIRED_KEYS_STORAGE = 'lifeos:tasks.fired-reminders';
const MAX_FIRED_KEYS = 400;

function readFiredKeys(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.sessionStorage.getItem(FIRED_KEYS_STORAGE);
    const parsed: unknown = raw ? JSON.parse(raw) : null;

    return Array.isArray(parsed)
      ? parsed.filter((key): key is string => typeof key === 'string')
      : [];
  } catch {
    return [];
  }
}

function persistFiredKeys(keys: string[]): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.setItem(FIRED_KEYS_STORAGE, JSON.stringify(keys));
  } catch {
    /* Приватный режим или переполненное хранилище — дедупликация остаётся в памяти. */
  }
}

/** Момент срабатывания напоминания и ключ, защищающий от повторной отправки. */
function resolveReminderMoment(
  task: Task,
  now: Date,
): { dueAt: Date; key: string } | null {
  const reminder = task.reminder;

  if (!reminder || isTaskCompleted(task, now)) {
    return null;
  }

  if (reminder.mode === 'once') {
    const dueAt = combineTaskDateTime(reminder.date, reminder.time);
    return dueAt
      ? { dueAt, key: `${task.id}:${reminder.date}:${reminder.time}:${task.updatedAt}` }
      : null;
  }

  if (!task.routine) {
    return null;
  }

  const periodKey = getRoutinePeriodKey(task.routine, now);
  const base = task.routine === 'daily' ? startOfDay(now) : startOfWeek(now, { weekStartsOn: 1 });
  const dueAt = combineTaskDateTime(formatTaskDateKey(base), reminder.time);

  return dueAt ? { dueAt, key: `${task.id}:${periodKey}:${task.updatedAt}` } : null;
}

/**
 * Фоновый планировщик напоминаний задач и рутин.
 * Обычные задачи напоминают один раз в выбранный момент, рутины — в каждый
 * свой период (ежедневно или по понедельникам для еженедельных).
 */
export class TaskReminderScheduler {
  private readonly adapter: StorageAdapter;
  private readonly onReminder: (reminder: TaskReminderEvent) => void;
  private readonly onError?: (error: unknown) => void;
  private readonly now: () => Date;
  private readonly intervalMs: number;
  private readonly firedKeys: Set<string>;
  private timerId: number | null = null;
  private isChecking = false;

  constructor(options: TaskReminderSchedulerOptions) {
    this.adapter = options.adapter ?? storageAdapter;
    this.onReminder = options.onReminder;
    this.onError = options.onError;
    this.now = options.now ?? (() => new Date());
    this.intervalMs = options.intervalMs ?? TASK_REMINDER_TICK_MS;
    this.firedKeys = new Set(readFiredKeys());
  }

  get isRunning(): boolean {
    return this.timerId !== null;
  }

  start(): void {
    if (this.timerId !== null || typeof window === 'undefined') {
      return;
    }

    void this.check();
    this.timerId = window.setInterval(() => {
      void this.check();
    }, this.intervalMs);
  }

  stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /** Немедленная проверка — например, сразу после сохранения напоминания. */
  async check(): Promise<void> {
    if (this.isChecking) {
      return;
    }

    this.isChecking = true;

    try {
      const now = this.now();
      const tasks = await loadTasks(this.adapter);
      const nowTime = now.getTime();

      tasks.forEach((task) => {
        const moment = resolveReminderMoment(task, now);

        if (!moment) {
          return;
        }

        const delta = nowTime - moment.dueAt.getTime();

        if (delta < 0 || delta > TASK_REMINDER_GRACE_MS) {
          return;
        }

        if (this.firedKeys.has(moment.key)) {
          return;
        }

        this.rememberFiredKey(moment.key);
        this.onReminder({ key: moment.key, task, dueAt: moment.dueAt });
      });
    } catch (error) {
      this.onError?.(error);
    } finally {
      this.isChecking = false;
    }
  }

  private rememberFiredKey(key: string): void {
    this.firedKeys.add(key);

    if (this.firedKeys.size > MAX_FIRED_KEYS) {
      const keys = [...this.firedKeys].slice(-MAX_FIRED_KEYS);
      this.firedKeys.clear();
      keys.forEach((item) => this.firedKeys.add(item));
    }

    persistFiredKeys([...this.firedKeys]);
  }
}
