import { storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';

import { combineHabitDateTime, formatHabitDateKey } from './datetime';
import { loadHabitEntries, loadHabits } from './habitService';
import type { Habit } from './types';

export interface HabitReminderEvent {
  /** Ключ отправленного напоминания (для tag и защиты от повторов). */
  key: string;
  habit: Habit;
  dueAt: Date;
}

export interface HabitReminderSchedulerOptions {
  adapter?: StorageAdapter;
  onReminder: (reminder: HabitReminderEvent) => void;
  onError?: (error: unknown) => void;
  /** Текущий момент — подменяется в тестах. */
  now?: () => Date;
  intervalMs?: number;
}

/** Период фоновой проверки напоминаний привычек. */
export const HABIT_REMINDER_TICK_MS = 20_000;

/** Просроченное напоминание ещё показываем, если таймер задержался. */
export const HABIT_REMINDER_GRACE_MS = 2 * 60_000;

const FIRED_KEYS_STORAGE = 'lifeos:habits.fired-reminders';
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

/**
 * Фоновый планировщик напоминаний привычек.
 * Если для привычки задано время и она ещё не отмечена сегодня,
 * в этот момент отправляется уведомление.
 */
export class HabitReminderScheduler {
  private readonly adapter: StorageAdapter;
  private readonly onReminder: (reminder: HabitReminderEvent) => void;
  private readonly onError?: (error: unknown) => void;
  private readonly now: () => Date;
  private readonly intervalMs: number;
  private readonly firedKeys: Set<string>;
  private timerId: number | null = null;
  private isChecking = false;

  constructor(options: HabitReminderSchedulerOptions) {
    this.adapter = options.adapter ?? storageAdapter;
    this.onReminder = options.onReminder;
    this.onError = options.onError;
    this.now = options.now ?? (() => new Date());
    this.intervalMs = options.intervalMs ?? HABIT_REMINDER_TICK_MS;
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

  /** Немедленная проверка — например, сразу после изменения привычки. */
  async check(): Promise<void> {
    if (this.isChecking) {
      return;
    }

    this.isChecking = true;

    try {
      const now = this.now();
      const todayKey = formatHabitDateKey(now);
      const [habits, entries] = await Promise.all([
        loadHabits(this.adapter),
        loadHabitEntries(this.adapter),
      ]);
      const doneToday = new Set(
        entries.filter((entry) => entry.date === todayKey).map((entry) => entry.habitId),
      );
      const nowTime = now.getTime();

      habits.forEach((habit) => {
        if (!habit.reminderTime || doneToday.has(habit.id)) {
          return;
        }

        const dueAt = combineHabitDateTime(todayKey, habit.reminderTime);

        if (!dueAt) {
          return;
        }

        const delta = nowTime - dueAt.getTime();

        if (delta < 0 || delta > HABIT_REMINDER_GRACE_MS) {
          return;
        }

        const key = `${habit.id}:${todayKey}:${habit.reminderTime}`;

        if (this.firedKeys.has(key)) {
          return;
        }

        this.rememberFiredKey(key);
        this.onReminder({ key, habit, dueAt });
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
