import { useState, type FormEvent } from 'react';
import { CalendarDays, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/cn';
import { ROUTINE_PERIODS, TASK_PRIORITIES, getRoutinePeriod } from '@/services/tasks/catalog';
import type { RoutinePeriod, TaskInput } from '@/services/tasks/types';
import type { SelectOption } from '@/types';

import { TASK_FIELD_CLASSES, TASK_TEXTAREA_CLASSES, TaskField } from './TaskField';

const FORM_ID = 'task-editor-form';

type TaskKind = 'task' | 'routine';

const KIND_OPTIONS: SelectOption<TaskKind>[] = [
  { value: 'task', label: 'Текущая задача' },
  { value: 'routine', label: 'Рутина' },
];

const ROUTINE_OPTIONS: SelectOption<RoutinePeriod>[] = ROUTINE_PERIODS.map((period) => ({
  value: period.id,
  label: period.label,
}));

interface TaskFormProps {
  mode: 'create' | 'edit';
  initial: TaskInput;
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<void>;
  onDelete?: () => void;
}

/** Форма создания и редактирования задачи или рутины. */
export function TaskForm({ mode, initial, onClose, onSubmit, onDelete }: TaskFormProps) {
  const [values, setValues] = useState<TaskInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isRoutine = values.routine !== null;
  const routineHint = values.routine ? getRoutinePeriod(values.routine).hint : null;

  const update = <K extends keyof TaskInput>(key: K, value: TaskInput[K]): void => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleKindChange = (kind: TaskKind): void => {
    setValues((current) => ({
      ...current,
      routine: kind === 'routine' ? (current.routine ?? 'daily') : null,
      deadline: kind === 'routine' ? null : current.deadline,
      completedPeriod: kind === 'routine' ? current.completedPeriod : null,
      isDone: kind === 'routine' ? false : current.isDone,
      completedAt: kind === 'routine' ? null : current.completedAt,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = values.title.trim();

    if (!title) {
      setError('Введите название задачи.');
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await onSubmit({
        ...values,
        title,
        notes: values.notes.trim(),
        deadline: isRoutine ? null : values.deadline,
        completedPeriod: isRoutine ? values.completedPeriod : null,
        isDone: isRoutine ? false : values.isDone,
        completedAt: isRoutine ? null : values.completedAt,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={
        mode === 'create'
          ? isRoutine
            ? 'Новая рутина'
            : 'Новая задача'
          : isRoutine
            ? 'Редактировать рутину'
            : 'Редактировать задачу'
      }
      description={
        isRoutine
          ? 'Рутина автоматически сбрасывается в начале нового периода.'
          : 'Задачу можно дополнить дедлайном, приоритетом и напоминанием.'
      }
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
            {isSaving ? 'Сохраняем…' : mode === 'create' ? 'Создать' : 'Сохранить'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="app-stack">
        <TaskField label="Название" htmlFor="task-title">
          <input
            id="task-title"
            className={TASK_FIELD_CLASSES}
            type="text"
            value={values.title}
            maxLength={120}
            placeholder={isRoutine ? 'Например, сделать зарядку' : 'Например, подготовить отчёт'}
            autoFocus
            onChange={(event) => update('title', event.target.value)}
          />
        </TaskField>

        <div className="space-y-1.5">
          <p className="text-[12px] font-medium text-ink-soft">Тип</p>
          <SegmentedControl
            label="Тип записи"
            value={isRoutine ? 'routine' : 'task'}
            options={KIND_OPTIONS}
            onChange={handleKindChange}
          />
        </div>

        {values.routine ? (
          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-ink-soft">Периодичность</p>
            <SegmentedControl
              label="Периодичность рутины"
              value={values.routine}
              options={ROUTINE_OPTIONS}
              onChange={(period) => update('routine', period)}
            />
            {routineHint ? (
              <p className="text-[11px] leading-snug text-ink-muted">{routineHint}</p>
            ) : null}
          </div>
        ) : (
          <TaskField label="Дедлайн (необязательно)" htmlFor="task-deadline">
            <div className="flex items-center gap-2">
              <input
                id="task-deadline"
                className={TASK_FIELD_CLASSES}
                type="date"
                value={values.deadline ?? ''}
                onChange={(event) => update('deadline', event.target.value || null)}
              />
              {values.deadline ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={CalendarDays}
                  onClick={() => update('deadline', null)}
                >
                  Убрать
                </Button>
              ) : null}
            </div>
          </TaskField>
        )}

        <div className="space-y-1.5">
          <p id="task-priority-label" className="text-[12px] font-medium text-ink-soft">
            Приоритет
          </p>
          <div
            role="radiogroup"
            aria-labelledby="task-priority-label"
            className="flex flex-wrap gap-1.5"
          >
            {TASK_PRIORITIES.map((priority) => {
              const isActive = values.priority === priority.id;

              return (
                <button
                  key={priority.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => update('priority', priority.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors',
                    isActive
                      ? 'border-transparent text-ink'
                      : 'border-line text-ink-soft hover:bg-surface-hover',
                  )}
                  style={
                    isActive
                      ? {
                          backgroundColor: `${priority.color}26`,
                          boxShadow: `inset 0 0 0 1px ${priority.color}`,
                        }
                      : undefined
                  }
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: priority.color }}
                    aria-hidden
                  />
                  {priority.label}
                </button>
              );
            })}
          </div>
        </div>

        <TaskField
          label="Заметки"
          htmlFor="task-notes"
          hint="Напоминание настраивается кнопкой с колокольчиком в списке задач."
        >
          <textarea
            id="task-notes"
            className={TASK_TEXTAREA_CLASSES}
            value={values.notes}
            rows={3}
            maxLength={400}
            placeholder="Детали, ссылки, контекст"
            onChange={(event) => update('notes', event.target.value)}
          />
        </TaskField>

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

