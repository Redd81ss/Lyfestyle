import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/hooks/useToast';
import {
  createHabit as createHabitInStorage,
  deleteHabit as deleteHabitInStorage,
  loadHabitEntries,
  loadHabits,
  sortHabits,
  toggleHabitEntry as toggleHabitEntryInStorage,
  updateHabit as updateHabitInStorage,
} from '@/services/habits/habitService';
import type { Habit, HabitEntry, HabitInput } from '@/services/habits/types';
import { onStorageChanged, storageAdapter } from '@/services/storage';

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface HabitsApi {
  habits: Habit[];
  entries: HabitEntry[];
  isLoading: boolean;
  createHabit: (input: HabitInput) => Promise<Habit | null>;
  updateHabit: (id: string, input: HabitInput) => Promise<Habit | null>;
  removeHabit: (id: string) => Promise<boolean>;
  /** Ставит или снимает отметку. null — операция не удалась. */
  toggleEntry: (habitId: string, date: string) => Promise<boolean | null>;
}

/** Состояние привычек и отметок: загрузка из хранилища и операции с тостами об ошибках. */
export function useHabits(): HabitsApi {
  const { notify } = useToast();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [entries, setEntries] = useState<HabitEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [nextHabits, nextEntries] = await Promise.all([
        loadHabits(storageAdapter),
        loadHabitEntries(storageAdapter),
      ]);
      setHabits(nextHabits);
      setEntries(nextEntries);
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось загрузить привычки',
        description: describeError(error, 'Попробуйте перезагрузить страницу.'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void reload();

    return onStorageChanged((detail) => {
      if (detail.reason !== 'write') {
        void reload();
      }
    });
  }, [reload]);

  const createHabit = useCallback(
    async (input: HabitInput): Promise<Habit | null> => {
      try {
        const created = await createHabitInStorage(storageAdapter, input);
        setHabits((current) => sortHabits([...current, created]));
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось создать привычку',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateHabit = useCallback(
    async (id: string, input: HabitInput): Promise<Habit | null> => {
      try {
        const saved = await updateHabitInStorage(storageAdapter, id, input);
        setHabits((current) =>
          sortHabits(current.map((habit) => (habit.id === id ? saved : habit))),
        );
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить привычку',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const removeHabit = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const removed = await deleteHabitInStorage(storageAdapter, id);

        if (removed) {
          setHabits((current) => current.filter((habit) => habit.id !== id));
          setEntries((current) => current.filter((entry) => entry.habitId !== id));
        }

        return removed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить привычку',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [notify],
  );

  const toggleEntry = useCallback(
    async (habitId: string, date: string): Promise<boolean | null> => {
      try {
        const result = await toggleHabitEntryInStorage(storageAdapter, habitId, date);
        setEntries(await loadHabitEntries(storageAdapter));
        return result.completed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить отметку',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  return {
    habits,
    entries,
    isLoading,
    createHabit,
    updateHabit,
    removeHabit,
    toggleEntry,
  };
}
