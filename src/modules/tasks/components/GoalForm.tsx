import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { createEntityId } from '@/services/storage';
import type { GoalInput } from '@/services/tasks/types';

import { TASK_FIELD_CLASSES, TASK_TEXTAREA_CLASSES, TaskField } from './TaskField';

const FORM_ID = 'goal-editor-form';

interface GoalFormProps {
  mode: 'create' | 'edit';
  initial: GoalInput;
  onClose: () => void;
  onSubmit: (input: GoalInput) => Promise<void>;
  onDelete?: () => void;
}

/** Форма цели с редактором этапов, от которых считается прогресс. */
export function GoalForm({ mode, initial, onClose, onSubmit, onDelete }: GoalFormProps) {
  const [values, setValues] = useState<GoalInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const updateStepTitle = (stepId: string, title: string): void => {
    setValues((current) => ({
      ...current,
      steps: current.steps.map((step) => (step.id === stepId ? { ...step, title } : step)),
    }));
  };

  const addStep = (): void => {
    setValues((current) => ({
      ...current,
      steps: [...current.steps, { id: createEntityId(), title: '', done: false }],
    }));
  };

  const removeStep = (stepId: string): void => {
    setValues((current) => ({
      ...current,
      steps: current.steps.filter((step) => step.id !== stepId),
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = values.title.trim();

    if (!title) {
      setError('Введите название цели.');
      return;
    }

    const steps = values.steps
      .map((step) => ({ ...step, title: step.title.trim() }))
      .filter((step) => step.title.length > 0);

    setError(null);
    setIsSaving(true);

    try {
      await onSubmit({ ...values, title, description: values.description.trim(), steps });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'create' ? 'Новая цель' : 'Редактировать цель'}
      description="Прогресс цели считается по выполненным этапам."
      footer={
        <>
          {onDelete ? (
            <Button variant="danger" size="sm" icon={Trash2} onClick={onDelete}>
              Удалить
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} disabled={isSaving}>
            {isSaving ? 'Сохраняем…' : mode === 'create' ? 'Создать цель' : 'Сохранить'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="app-stack">
        <TaskField label="Название" htmlFor="goal-title">
          <input
            id="goal-title"
            className={TASK_FIELD_CLASSES}
            type="text"
            value={values.title}
            maxLength={120}
            placeholder="Например, выучить английский до B2"
            autoFocus
            onChange={(event) =>
              setValues((current) => ({ ...current, title: event.target.value }))
            }
          />
        </TaskField>

        <TaskField label="Описание" htmlFor="goal-description">
          <textarea
            id="goal-description"
            className={TASK_TEXTAREA_CLASSES}
            value={values.description}
            rows={3}
            maxLength={400}
            placeholder="Зачем эта цель и как поймёте, что она достигнута"
            onChange={(event) =>
              setValues((current) => ({ ...current, description: event.target.value }))
            }
          />
        </TaskField>

        <TaskField label="Желаемый срок (необязательно)" htmlFor="goal-deadline">
          <input
            id="goal-deadline"
            className={TASK_FIELD_CLASSES}
            type="date"
            value={values.deadline ?? ''}
            onChange={(event) =>
              setValues((current) => ({ ...current, deadline: event.target.value || null }))
            }
          />
        </TaskField>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-ink-soft">Этапы цели</p>
            <Button size="sm" variant="secondary" icon={Plus} onClick={addStep}>
              Добавить этап
            </Button>
          </div>

          {values.steps.length === 0 ? (
            <p className="rounded-md bg-subtle px-3 py-2 text-[11.5px] leading-snug text-ink-muted">
              Добавьте этапы — прогресс-бар будет заполняться по мере их выполнения.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {values.steps.map((step, index) => (
                <li key={step.id} className="flex items-center gap-1.5">
                  <input
                    className={TASK_FIELD_CLASSES}
                    type="text"
                    value={step.title}
                    maxLength={120}
                    placeholder={`Этап ${index + 1}`}
                    aria-label={`Название этапа ${index + 1}`}
                    onChange={(event) => updateStepTitle(step.id, event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => removeStep(step.id)}
                    aria-label={`Удалить этап ${index + 1}`}
                    className="grid size-8 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 size={14} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="text-[11px] leading-snug text-ink-muted">
            Отмечать этапы выполненными можно прямо на карточке цели.
          </p>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-md bg-danger-soft px-3 py-2 text-[12px] leading-snug text-danger"
          >
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}

