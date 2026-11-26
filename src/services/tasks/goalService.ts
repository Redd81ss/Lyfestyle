import { isRecord } from '@/lib/guards';
import { createEntityId, nowIso, Repository, storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';
import { STORAGE_KEYS } from '@/services/storage/keys';

import { TASK_DATE_PATTERN, parseTaskDate } from './datetime';
import type { Goal, GoalInput, GoalProgress, GoalStep } from './types';

function createRepository(adapter: StorageAdapter): Repository<Goal> {
  return new Repository<Goal>(adapter, STORAGE_KEYS.taskGoals);
}

function pickDate(value: unknown): string | null {
  return typeof value === 'string' && TASK_DATE_PATTERN.test(value) && parseTaskDate(value)
    ? value
    : null;
}

function normalizeStep(input: unknown): GoalStep | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';

  if (!title) {
    return null;
  }

  return {
    id: typeof input.id === 'string' && input.id ? input.id : createEntityId(),
    title,
    done: input.done === true,
  };
}

function normalizeSteps(input: unknown): GoalStep[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const steps: GoalStep[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const step = normalizeStep(item);

    if (step && !seen.has(step.id)) {
      seen.add(step.id);
      steps.push(step);
    }
  });

  return steps;
}

/** Приводит произвольные данные из хранилища к валидной цели. */
export function normalizeGoal(input: unknown): Goal | null {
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
    description: typeof input.description === 'string' ? input.description.trim() : '',
    deadline: pickDate(input.deadline),
    steps: normalizeSteps(input.steps),
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeGoals(input: unknown): Goal[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const goals: Goal[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const goal = normalizeGoal(item);

    if (goal && !seen.has(goal.id)) {
      seen.add(goal.id);
      goals.push(goal);
    }
  });

  return goals;
}

/** Прогресс цели от выполненных этапов; цель без этапов — 0 %. */
export function getGoalProgress(goal: Goal): GoalProgress {
  const totalSteps = goal.steps.length;
  const doneSteps = goal.steps.filter((step) => step.done).length;
  const percent = totalSteps === 0 ? 0 : Math.round((doneSteps / totalSteps) * 100);

  return { doneSteps, totalSteps, percent };
}

/** Ближайшие дедлайны выше, цели без дедлайна — в конце. */
export function sortGoals(goals: Goal[]): Goal[] {
  return [...goals].sort(
    (left, right) =>
      (left.deadline ?? '9999-12-31').localeCompare(right.deadline ?? '9999-12-31') ||
      left.title.localeCompare(right.title, 'ru'),
  );
}

/** Превращает сохранённую цель в данные формы. */
export function toGoalInput(goal: Goal): GoalInput {
  return {
    title: goal.title,
    description: goal.description,
    deadline: goal.deadline,
    steps: goal.steps,
  };
}

export async function loadGoals(adapter: StorageAdapter = storageAdapter): Promise<Goal[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.taskGoals);
  return sortGoals(normalizeGoals(raw));
}

export async function createGoal(adapter: StorageAdapter, input: GoalInput): Promise<Goal> {
  const timestamp = nowIso();
  const goal = normalizeGoal({
    ...input,
    id: createEntityId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!goal) {
    throw new Error('Не удалось создать цель: проверьте название.');
  }

  await createRepository(adapter).create(goal);
  return goal;
}

export async function updateGoal(
  adapter: StorageAdapter,
  id: string,
  input: GoalInput,
): Promise<Goal> {
  const repository = createRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Цель не найдена — возможно, она уже удалена.');
  }

  const updated = normalizeGoal({
    ...input,
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить цель: проверьте название.');
  }

  const saved = await repository.update(id, { ...updated, updatedAt: nowIso() });

  if (!saved) {
    throw new Error('Не удалось сохранить цель — попробуйте ещё раз.');
  }

  return saved;
}

export async function deleteGoal(adapter: StorageAdapter, id: string): Promise<boolean> {
  return createRepository(adapter).remove(id);
}

/** Собирает частичное обновление цели (например, отметку этапа). */
export function withGoalChanges(goal: Goal, patch: Partial<GoalInput>): GoalInput {
  return { ...toGoalInput(goal), ...patch };
}
