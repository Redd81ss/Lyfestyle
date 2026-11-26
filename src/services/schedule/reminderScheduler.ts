import { addDays } from 'date-fns';

import { storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';

import { getOccurrencesForRange } from './occurrences';
import { loadScheduleEvents } from './scheduleService';
import type { ReminderMinutes, ScheduleEvent } from './types';

export interface ScheduleReminder {
  /** Ключ отправленного напоминания (для tag и защиты от повторов). */
  key: string;
  event: ScheduleEvent;
  start: Date;
  end: Date;
  /** 0 — напоминание в момент начала. */
  minutesBefore: ReminderMinutes;
}

export interface ReminderSchedulerOptions {
  adapter?: StorageAdapter;
  onReminder: (reminder: ScheduleReminder) => void;
  onError?: (error: unknown) => void;
  /** Текущий момент — подменяется в тестах. */
  now?: () => Date;
  intervalMs?: number;
}

/** Период фоновой проверки расписания. */
export const REMINDER_TICK_MS = 20_000;

/**
 * Насколько «просроченное» напоминание ещё имеет смысл показать:
 * таймер мог задержаться из-за сна вкладки или краткой неактивности.
 */
export const REMINDER_GRACE_MS = 2 * 60_000;

const FIRED_KEYS_STORAGE = 'lifeos:schedule.fired-reminders';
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
 * Фоновый планировщик напоминаний расписания.
 * Работает на таймере в открытой вкладке: раз в 20 секунд читает события,
 * разворачивает повторения и отдаёт наружу те, чей момент напоминания наступил.
 * Уже отправленные напоминания запоминаются в sessionStorage, чтобы
 * перезагрузка страницы не приводила к дублям.
 */
export class ScheduleReminderScheduler {
  private readonly adapter: StorageAdapter;
  private readonly onReminder: (reminder: ScheduleReminder) => void;
  private readonly onError?: (error: unknown) => void;
  private readonly now: () => Date;
  private readonly intervalMs: number;
  private readonly firedKeys: Set<string>;
  private timerId: number | null = null;
  private isChecking = false;

  constructor(options: ReminderSchedulerOptions) {
    this.adapter = options.adapter ?? storageAdapter;
    this.onReminder = options.onReminder;
    this.onError = options.onError;
    this.now = options.now ?? (() => new Date());
    this.intervalMs = options.intervalMs ?? REMINDER_TICK_MS;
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

  /** Немедленная проверка — например, сразу после создания события. */
  async check(): Promise<void> {
    if (this.isChecking) {
      return;
    }

    this.isChecking = true;

    try {
      const now = this.now();
      const events = await loadScheduleEvents(this.adapter);
      const occurrences = getOccurrencesForRange(events, addDays(now, -1), addDays(now, 1));
      const nowTime = now.getTime();

      occurrences.forEach((occurrence) => {
        const minutesBefore = occurrence.event.reminderMinutes;

        if (minutesBefore === null) {
          return;
        }

        const dueAt = occurrence.start.getTime() - minutesBefore * 60_000;

        if (dueAt > nowTime || nowTime - dueAt > REMINDER_GRACE_MS) {
          return;
        }

        // updatedAt в ключе: после правки события напоминание имеет право сработать заново.
        const key = `${occurrence.key}:${minutesBefore}:${occurrence.event.updatedAt}`;

        if (this.firedKeys.has(key)) {
          return;
        }

        this.rememberFiredKey(key);
        this.onReminder({
          key,
          event: occurrence.event,
          start: occurrence.start,
          end: occurrence.end,
          minutesBefore,
        });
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
