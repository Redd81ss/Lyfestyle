import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/hooks/useToast';
import { createEntityId, onStorageChanged, storageAdapter } from '@/services/storage';
import {
  createGoal as createGoalInStorage,
  deleteGoal as deleteGoalInStorage,
  loadGoals,
  sortGoals,
  updateGoal as updateGoalInStorage,
  withGoalChanges,
} from '@/services/tasks/goalService';
import type { Goal, GoalInput } from '@/services/tasks/types';

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface GoalsApi {
  goals: Goal[];
  isLoading: boolean;
  createGoal: (input: GoalInput) => Promise<Goal | null>;
  updateGoal: (id: string, input: GoalInput) => Promise<Goal | null>;
  removeGoal: (id: string) => Promise<boolean>;
  addGoalStep: (goal: Goal, title: string) => Promise<Goal | null>;
  toggleGoalStep: (goal: Goal, stepId: string) => Promise<Goal | null>;
  removeGoalStep: (goal: Goal, stepId: string) => Promise<Goal | null>;
}

/** Состояние долгосрочных целей: загрузка, CRUD и работа с этапами. */
export function useGoals(): GoalsApi {
  const { notify } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setGoals(await loadGoals(storageAdapter));
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось загрузить цели',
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

  const createGoal = useCallback(
    async (input: GoalInput): Promise<Goal | null> => {
      try {
        const created = await createGoalInStorage(storageAdapter, input);
        setGoals((current) => sortGoals([...current, created]));
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось создать цель',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateGoal = useCallback(
    async (id: string, input: GoalInput): Promise<Goal | null> => {
      try {
        const saved = await updateGoalInStorage(storageAdapter, id, input);
        setGoals((current) => sortGoals(current.map((goal) => (goal.id === id ? saved : goal))));
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить цель',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const patchGoal = useCallback(
    async (goal: Goal, patch: Partial<GoalInput>): Promise<Goal | null> =>
      updateGoal(goal.id, withGoalChanges(goal, patch)),
    [updateGoal],
  );

  const removeGoal = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const removed = await deleteGoalInStorage(storageAdapter, id);

        if (removed) {
          setGoals((current) => current.filter((goal) => goal.id !== id));
        }

        return removed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить цель',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [notify],
  );

  const addGoalStep = useCallback(
    async (goal: Goal, title: string): Promise<Goal | null> => {
      const trimmed = title.trim();

      if (!trimmed) {
        return null;
      }

      return patchGoal(goal, {
        steps: [...goal.steps, { id: createEntityId(), title: trimmed, done: false }],
      });
    },
    [patchGoal],
  );

  const toggleGoalStep = useCallback(
    async (goal: Goal, stepId: string): Promise<Goal | null> =>
      patchGoal(goal, {
        steps: goal.steps.map((step) =>
          step.id === stepId ? { ...step, done: !step.done } : step,
        ),
      }),
    [patchGoal],
  );

  const removeGoalStep = useCallback(
    async (goal: Goal, stepId: string): Promise<Goal | null> =>
      patchGoal(goal, {
        steps: goal.steps.filter((step) => step.id !== stepId),
      }),
    [patchGoal],
  );

  return {
    goals,
    isLoading,
    createGoal,
    updateGoal,
    removeGoal,
    addGoalStep,
    toggleGoalStep,
    removeGoalStep,
  };
}
