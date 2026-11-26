import { isRecord } from '@/lib/guards';
import { createEntityId, nowIso, Repository, storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';
import { STORAGE_KEYS } from '@/services/storage/keys';

import { REMINDER_MINUTES, SCHEDULE_CATEGORIES } from './catalog';
import {
  EVENT_DATE_PATTERN,
  EVENT_TIME_PATTERN,
  fromMinutes,
  parseEventDate,
  toMinutes,
} from './datetime';
import type {
  ReminderMinutes,
  RepeatRule,
  ScheduleCategoryId,
  ScheduleEvent,
  ScheduleEventInput,
} from './types';

const REPEAT_RULES: readonly RepeatRule[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];
const DEFAULT_START_TIME = '09:00';
const DEFAULT_DURATION_MINUTES = 60;
const LAST_MINUTE_OF_DAY = 23 * 60 + 59;

function createRepository(adapter: StorageAdapter): Repository<ScheduleEvent> {
  return new Repository<ScheduleEvent>(adapter, STORAGE_KEYS.scheduleEvents);
}

function pickTime(value: unknown, fallback: string): string {
  return typeof value === 'string' && EVENT_TIME_PATTERN.test(value) ? value : fallback;
}

function resolveEndTime(startTime: string, value: unknown): string {
  const start = toMinutes(startTime);
  const fallback = fromMinutes(Math.min(start + DEFAULT_DURATION_MINUTES, LAST_MINUTE_OF_DAY));
  const endTime = pickTime(value, fallback);

  return toMinutes(endTime) > start
    ? endTime
    : fromMinutes(Math.min(start + DEFAULT_DURATION_MINUTES, LAST_MINUTE_OF_DAY));
}

function pickCategory(value: unknown): ScheduleCategoryId {
  if (typeof value === 'string') {
    const found = SCHEDULE_CATEGORIES.find((category) => category.id === value);

    if (found) {
      return found.id;
    }
  }

  return 'other';
}

function pickRepeat(value: unknown): RepeatRule {
  if (typeof value === 'string') {
    const found = REPEAT_RULES.find((rule) => rule === value);

    if (found) {
      return found;
    }
  }

  return 'none';
}

function pickReminder(value: unknown): ReminderMinutes | null {
  if (typeof value === 'number') {
    const found = REMINDER_MINUTES.find((minutes) => minutes === value);

    if (found !== undefined) {
      return found;
    }
  }

  return null;
}

/** Приводит произвольные данные из хранилища к валидному событию. */
export function normalizeScheduleEvent(input: unknown): ScheduleEvent | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const date =
    typeof input.date === 'string' && EVENT_DATE_PATTERN.test(input.date)
      ? parseEventDate(input.date)
      : null;

  if (!title || !date || typeof input.date !== 'string') {
    return null;
  }

  const startTime = pickTime(input.startTime, DEFAULT_START_TIME);
  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : nowIso();

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    title,
    date: input.date,
    startTime,
    endTime: resolveEndTime(startTime, input.endTime),
    description: typeof input.description === 'string' ? input.description.trim() : '',
    category: pickCategory(input.category),
    repeat: pickRepeat(input.repeat),
    reminderMinutes: pickReminder(input.reminderMinutes),
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeScheduleEvents(input: unknown): ScheduleEvent[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const events: ScheduleEvent[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const event = normalizeScheduleEvent(item);

    if (event && !seen.has(event.id)) {
      seen.add(event.id);
      events.push(event);
    }
  });

  return events;
}

/** Стабильная сортировка: по дате, затем по времени начала, затем по названию. */
export function sortScheduleEvents(events: ScheduleEvent[]): ScheduleEvent[] {
  return [...events].sort(
    (left, right) =>
      left.date.localeCompare(right.date) ||
      left.startTime.localeCompare(right.startTime) ||
      left.title.localeCompare(right.title, 'ru'),
  );
}

export async function loadScheduleEvents(
  adapter: StorageAdapter = storageAdapter,
): Promise<ScheduleEvent[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.scheduleEvents);
  return sortScheduleEvents(normalizeScheduleEvents(raw));
}

export async function createScheduleEvent(
  adapter: StorageAdapter,
  input: ScheduleEventInput,
): Promise<ScheduleEvent> {
  const timestamp = nowIso();
  const event = normalizeScheduleEvent({
    ...input,
    id: createEntityId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!event) {
    throw new Error('Не удалось создать событие: проверьте название и дату.');
  }

  await createRepository(adapter).create(event);
  return event;
}

export async function updateScheduleEvent(
  adapter: StorageAdapter,
  id: string,
  input: ScheduleEventInput,
): Promise<ScheduleEvent> {
  const repository = createRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Событие не найдено — возможно, оно уже удалено.');
  }

  const updated = normalizeScheduleEvent({
    ...input,
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить событие: проверьте название и дату.');
  }

  const saved = await repository.update(id, { ...updated, updatedAt: nowIso() });

  if (!saved) {
    throw new Error('Не удалось сохранить событие — попробуйте ещё раз.');
  }

  return saved;
}

export async function deleteScheduleEvent(
  adapter: StorageAdapter,
  id: string,
): Promise<boolean> {
  return createRepository(adapter).remove(id);
}
