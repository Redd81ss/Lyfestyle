import { isRecord } from '@/lib/guards';
import { createEntityId, nowIso, Repository, storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';
import { STORAGE_KEYS } from '@/services/storage/keys';

import { HABIT_COLORS, HABIT_ICONS, HABIT_MAX_TIMES_PER_WEEK } from './catalog';
import {
  HABIT_DATE_PATTERN,
  HABIT_TIME_PATTERN,
  parseHabitDate,
} from './datetime';
import type {
  Habit,
  HabitColorId,
  HabitEntry,
  HabitGoal,
  HabitGoalType,
  HabitIconId,
  HabitInput,
  HabitToggleResult,
} from './types';

const DEFAULT_WEEKLY_TARGET = 3;

function createHabitRepository(adapter: StorageAdapter): Repository<Habit> {
  return new Repository<Habit>(adapter, STORAGE_KEYS.habits);
}

function createHabitEntryRepository(adapter: StorageAdapter): Repository<HabitEntry> {
  return new Repository<HabitEntry>(adapter, STORAGE_KEYS.habitEntries);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function pickIcon(value: unknown): HabitIconId {
  if (typeof value === 'string') {
    const found = HABIT_ICONS.find((preset) => preset.id === value);

    if (found) {
      return found.id;
    }
  }

  return HABIT_ICONS[0].id;
}

function pickColor(value: unknown): HabitColorId {
  if (typeof value === 'string') {
    const found = HABIT_COLORS.find((preset) => preset.id === value);

    if (found) {
      return found.id;
    }
  }

  return HABIT_COLORS[0].id;
}

function pickGoal(value: unknown): HabitGoal {
  const type: HabitGoalType = isRecord(value) && value.type === 'weekly' ? 'weekly' : 'daily';

  if (type === 'daily') {
    return { type, timesPerWeek: HABIT_MAX_TIMES_PER_WEEK };
  }

  const raw =
    isRecord(value) && typeof value.timesPerWeek === 'number'
      ? Math.round(value.timesPerWeek)
      : DEFAULT_WEEKLY_TARGET;

  return {
    type,
    timesPerWeek: clamp(raw, 1, HABIT_MAX_TIMES_PER_WEEK),
  };
}

function pickReminderTime(value: unknown): string | null {
  return typeof value === 'string' && HABIT_TIME_PATTERN.test(value) ? value : null;
}

/** Приводит произвольные данные из хранилища к валидной привычке. */
export function normalizeHabit(input: unknown): Habit | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';

  if (!title) {
    return null;
  }

  const now = nowIso();
  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : now;

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    title,
    icon: pickIcon(input.icon),
    color: pickColor(input.color),
    goal: pickGoal(input.goal),
    reminderTime: pickReminderTime(input.reminderTime),
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeHabits(input: unknown): Habit[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const habits: Habit[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const habit = normalizeHabit(item);

    if (habit && !seen.has(habit.id)) {
      seen.add(habit.id);
      habits.push(habit);
    }
  });

  return habits;
}

/** Приводит произвольные данные к валидной отметке выполнения. */
export function normalizeHabitEntry(input: unknown): HabitEntry | null {
  if (!isRecord(input)) {
    return null;
  }

  const habitId = typeof input.habitId === 'string' ? input.habitId : '';
  const date =
    typeof input.date === 'string' && HABIT_DATE_PATTERN.test(input.date) && parseHabitDate(input.date)
      ? input.date
      : null;

  if (!habitId || !date) {
    return null;
  }

  const now = nowIso();
  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : now;

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    habitId,
    date,
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

/** Убирает дубли: за один день у привычки может быть только одна отметка. */
export function normalizeHabitEntries(input: unknown): HabitEntry[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const entries: HabitEntry[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const entry = normalizeHabitEntry(item);

    if (!entry) {
      return;
    }

    const key = getHabitEntryKey(entry.habitId, entry.date);

    if (!seen.has(key)) {
      seen.add(key);
      entries.push(entry);
    }
  });

  return entries;
}

/** Ключ отметки привычки за день — для быстрого поиска в UI. */
export function getHabitEntryKey(habitId: string, date: string): string {
  return `${habitId}:${date}`;
}

/** Стабильная сортировка: привычки в порядке создания. */
export function sortHabits(habits: Habit[]): Habit[] {
  return [...habits].sort(
    (left, right) =>
      left.createdAt.localeCompare(right.createdAt) || left.title.localeCompare(right.title, 'ru'),
  );
}

/** Превращает сохранённую привычку в данные формы. */
export function toHabitInput(habit: Habit): HabitInput {
  return {
    title: habit.title,
    icon: habit.icon,
    color: habit.color,
    goal: habit.goal,
    reminderTime: habit.reminderTime,
  };
}

export async function loadHabits(adapter: StorageAdapter = storageAdapter): Promise<Habit[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.habits);
  return sortHabits(normalizeHabits(raw));
}

export async function loadHabitEntries(
  adapter: StorageAdapter = storageAdapter,
): Promise<HabitEntry[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.habitEntries);
  return normalizeHabitEntries(raw);
}

export async function createHabit(adapter: StorageAdapter, input: HabitInput): Promise<Habit> {
  const timestamp = nowIso();
  const habit = normalizeHabit({
    ...input,
    id: createEntityId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!habit) {
    throw new Error('Не удалось создать привычку: проверьте название.');
  }

  await createHabitRepository(adapter).create(habit);
  return habit;
}

export async function updateHabit(
  adapter: StorageAdapter,
  id: string,
  input: HabitInput,
): Promise<Habit> {
  const repository = createHabitRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Привычка не найдена — возможно, она уже удалена.');
  }

  const updated = normalizeHabit({
    ...input,
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить привычку: проверьте название.');
  }

  const saved = await repository.update(id, { ...updated, updatedAt: nowIso() });

  if (!saved) {
    throw new Error('Не удалось сохранить привычку — попробуйте ещё раз.');
  }

  return saved;
}

/** Удаляет привычку вместе со всеми её отметками. */
export async function deleteHabit(adapter: StorageAdapter, id: string): Promise<boolean> {
  const removed = await createHabitRepository(adapter).remove(id);

  if (!removed) {
    return false;
  }

  const entryRepository = createHabitEntryRepository(adapter);
  const entries = await entryRepository.getAll();
  await entryRepository.replaceAll(entries.filter((entry) => entry.habitId !== id));

  return true;
}

/** Ставит или снимает отметку выполнения за конкретный день. */
export async function toggleHabitEntry(
  adapter: StorageAdapter,
  habitId: string,
  date: string,
): Promise<HabitToggleResult> {
  if (!habitId || !HABIT_DATE_PATTERN.test(date) || !parseHabitDate(date)) {
    throw new Error('Некорректная дата отметки привычки.');
  }

  const repository = createHabitEntryRepository(adapter);
  const entries = await repository.getAll();
  const existing = entries.find((entry) => entry.habitId === habitId && entry.date === date);

  if (existing) {
    await repository.remove(existing.id);
    return { habitId, date, completed: false };
  }

  const timestamp = nowIso();
  await repository.create({
    id: createEntityId(),
    habitId,
    date,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  return { habitId, date, completed: true };
}

/** Собирает частичное обновление привычки без потери цели и напоминания. */
export function withHabitChanges(habit: Habit, patch: Partial<HabitInput>): HabitInput {
  return { ...toHabitInput(habit), ...patch };
}
