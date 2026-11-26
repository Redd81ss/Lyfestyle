import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/hooks/useToast';
import { nowIso, onStorageChanged, storageAdapter } from '@/services/storage';
import {
  createTask as createTaskInStorage,
  deleteTask as deleteTaskInStorage,
  getTaskCompletionPeriod,
  loadTasks,
  sortTasks,
  updateTask as updateTaskInStorage,
  withTaskChanges,
} from '@/services/tasks/taskService';
import { isTaskCompleted } from '@/services/tasks/datetime';
import type { Task, TaskInput, TaskReminder } from '@/services/tasks/types';

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface TasksApi {
  tasks: Task[];
  isLoading: boolean;
  createTask: (input: TaskInput) => Promise<Task | null>;
  updateTask: (id: string, input: TaskInput) => Promise<Task | null>;
  removeTask: (id: string) => Promise<boolean>;
  toggleTaskCompletion: (task: Task) => Promise<Task | null>;
  setTaskReminder: (task: Task, reminder: TaskReminder | null) => Promise<Task | null>;
  markTaskScheduled: (
    task: Task,
    scheduleEventId: string,
    scheduledFor: string,
  ) => Promise<Task | null>;
}

/** Состояние задач и рутин: загрузка из хранилища и операции с тостами об ошибках. */
export function useTasks(): TasksApi {
  const { notify } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setTasks(sortTasks(await loadTasks(storageAdapter)));
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось загрузить задачи',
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

  const createTask = useCallback(
    async (input: TaskInput): Promise<Task | null> => {
      try {
        const created = await createTaskInStorage(storageAdapter, input);
        setTasks((current) => sortTasks([...current, created]));
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось создать задачу',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateTask = useCallback(
    async (id: string, input: TaskInput): Promise<Task | null> => {
      try {
        const saved = await updateTaskInStorage(storageAdapter, id, input);
        setTasks((current) => sortTasks(current.map((task) => (task.id === id ? saved : task))));
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить задачу',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const patchTask = useCallback(
    async (task: Task, patch: Partial<TaskInput>): Promise<Task | null> =>
      updateTask(task.id, withTaskChanges(task, patch)),
    [updateTask],
  );

  const removeTask = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const removed = await deleteTaskInStorage(storageAdapter, id);

        if (removed) {
          setTasks((current) => current.filter((task) => task.id !== id));
        }

        return removed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить задачу',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [notify],
  );

  const toggleTaskCompletion = useCallback(
    async (task: Task): Promise<Task | null> => {
      const now = new Date();
      const isCompleted = isTaskCompleted(task, now);

      if (task.routine) {
        return patchTask(task, {
          completedPeriod: isCompleted ? null : getTaskCompletionPeriod(task, now),
        });
      }

      return patchTask(task, {
        isDone: !isCompleted,
        completedAt: isCompleted ? null : nowIso(),
      });
    },
    [patchTask],
  );

  const setTaskReminder = useCallback(
    async (task: Task, reminder: TaskReminder | null): Promise<Task | null> =>
      patchTask(task, { reminder }),
    [patchTask],
  );

  const markTaskScheduled = useCallback(
    async (task: Task, scheduleEventId: string, scheduledFor: string): Promise<Task | null> =>
      patchTask(task, { scheduleEventId, scheduledFor }),
    [patchTask],
  );

  return {
    tasks,
    isLoading,
    createTask,
    updateTask,
    removeTask,
    toggleTaskCompletion,
    setTaskReminder,
    markTaskScheduled,
  };
}
