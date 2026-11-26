import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Flag, Pencil, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import { getGoalProgress } from '@/services/tasks/goalService';
import type { Goal } from '@/services/tasks/types';

import { TASK_FIELD_CLASSES } from './TaskField';
import { getDeadlineInfo } from '../utils';

interface GoalCardProps {
  goal: Goal;
  now: Date;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
  onAddStep: (goal: Goal, title: string) => Promise<void>;
  onToggleStep: (goal: Goal, stepId: string) => void;
  onRemoveStep: (goal: Goal, stepId: string) => void;
}

/** Карточка долгосрочной цели: прогресс-бар, этапы и быстрое добавление. */
export function GoalCard({
  goal,
  now,
  onEdit,
  onDelete,
  onAddStep,
  onToggleStep,
  onRemoveStep,
}: GoalCardProps) {
  const [newStep, setNewStep] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const progress = getGoalProgress(goal);
  const isComplete = progress.totalSteps > 0 && progress.percent === 100;
  const deadline = isComplete ? null : getDeadlineInfo(goal.deadline, now);

  const handleAddStep = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = newStep.trim();

    if (!title) {
      return;
    }

    setIsAdding(true);

    try {
      await onAddStep(goal, title);
      setNewStep('');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <Card className="app-card-pad flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-[14px] leading-snug font-semibold text-ink">{goal.title}</h3>

            {deadline ? (
              <StatusBadge tone={deadline.tone} icon={Flag}>
                {deadline.text}
              </StatusBadge>
            ) : null}

            {isComplete ? (
              <StatusBadge tone="success" icon={CheckCircle2}>
                Достигнута
              </StatusBadge>
            ) : null}
          </div>

          {goal.description ? (
            <p className="mt-1.5 text-[12.5px] leading-snug text-ink-muted">{goal.description}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onEdit(goal)}
            aria-label={`Изменить цель «${goal.title}»`}
            title="Редактировать"
            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Pencil size={14} aria-hidden />
          </button>

          <button
            type="button"
            onClick={() => onDelete(goal)}
            aria-label={`Удалить цель «${goal.title}»`}
            title="Удалить"
            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 size={14} aria-hidden />
          </button>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11.5px]">
          <span className="font-medium text-ink-soft">Прогресс</span>
          <span className="font-semibold text-ink tabular-nums">
            {progress.doneSteps} из {progress.totalSteps} · {progress.percent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={`Выполнение цели «${goal.title}»`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          className="mt-1.5 h-2 overflow-hidden rounded-full bg-subtle"
        >
          <span
            className={cn(
              'block h-full rounded-full transition-[width] duration-300',
              isComplete ? 'bg-success' : 'bg-accent',
            )}
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </div>

      <div className="mt-3 flex-1">
        <p className="text-[11.5px] font-medium text-ink-soft">Этапы</p>

        {goal.steps.length === 0 ? (
          <p className="mt-1.5 rounded-md bg-subtle px-3 py-2 text-[11.5px] leading-snug text-ink-muted">
            Добавьте первый этап — он станет основой прогресс-бара.
          </p>
        ) : (
          <ul className="mt-1.5 space-y-1.5">
            {goal.steps.map((step) => (
              <li
                key={step.id}
                className="flex items-center gap-2 rounded-md border border-line px-2 py-1.5"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={step.done}
                  aria-label={
                    step.done
                      ? `Отменить выполнение этапа «${step.title}»`
                      : `Отметить этап «${step.title}» выполненным`
                  }
                  onClick={() => onToggleStep(goal, step.id)}
                  className={cn(
                    'grid size-5 shrink-0 place-items-center rounded-full border transition-colors',
                    step.done
                      ? 'border-success bg-success-soft text-success'
                      : 'border-line-strong bg-surface text-transparent hover:border-accent hover:text-accent',
                  )}
                >
                  <Check size={11} strokeWidth={3} aria-hidden />
                </button>

                <p
                  className={cn(
                    'min-w-0 flex-1 text-[12.5px] leading-snug text-ink',
                    step.done && 'text-ink-muted line-through',
                  )}
                >
                  {step.title}
                </p>

                <button
                  type="button"
                  onClick={() => onRemoveStep(goal, step.id)}
                  aria-label={`Удалить этап «${step.title}»`}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={13} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={(event) => void handleAddStep(event)}
          className="mt-2 flex items-center gap-1.5"
        >
          <input
            className={TASK_FIELD_CLASSES}
            type="text"
            value={newStep}
            maxLength={120}
            placeholder="Новый этап цели"
            aria-label={`Новый этап цели «${goal.title}»`}
            onChange={(event) => setNewStep(event.target.value)}
          />
          <Button
            size="sm"
            variant="secondary"
            type="submit"
            icon={Plus}
            disabled={isAdding || newStep.trim().length === 0}
          >
            {isAdding ? 'Добавляем…' : 'Добавить'}
          </Button>
        </form>
      </div>
    </Card>
  );
}

