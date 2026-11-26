import { useState, type FormEvent } from 'react';
import { CalendarPlus } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { REMINDER_OPTIONS, SCHEDULE_CATEGORIES } from '@/services/schedule/catalog';
import { toMinutes } from '@/services/schedule/datetime';
import type { ReminderMinutes } from '@/services/schedule/types';
import { TASK_DATE_PATTERN } from '@/services/tasks/datetime';
import type { Task } from '@/services/tasks/types';

import { TASK_FIELD_CLASSES, TaskField } from './TaskField';
import { buildTaskScheduleDraft, formatScheduledMoment, type TaskScheduleDraft } from '../utils';

const FORM_ID = 'task-schedule-form';

interface ScheduleTaskModalProps {
  task: Task;
  onClose: () => void;
  onSubmit: (draft: TaskScheduleDraft) => Promise<void>;
}

/** Форма переноса задачи в расписание: дата, время, категория и напоминание блока. */
export function ScheduleTaskModal({ task, onClose, onSubmit }: ScheduleTaskModalProps) {
  const [values, setValues] = useState<TaskScheduleDraft>(() => buildTaskScheduleDraft(task));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const scheduledLabel = formatScheduledMoment(task.scheduledFor);

  const update = <K extends keyof TaskScheduleDraft>(
    key: K,
    value: TaskScheduleDraft[K],
  ): void => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!TASK_DATE_PATTERN.test(values.date)) {
      setError('Укажите дату блока.');
      return;
    }

    if (toMinutes(values.endTime) <= toMinutes(values.startTime)) {
      setError('Время окончания должно быть позже времени начала.');
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await onSubmit(values);
    } finally {
      setIsSaving(false);
    }
  };

  const reminderValue = values.reminderMinutes === null ? 'none' : String(values.reminderMinutes);

  return (
    <Modal
      open
      onClose={onClose}
      title="Запланировать в расписание"
      description={`Задача «${task.title}» станет временным блоком в модуле «Расписание».`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button
            variant="primary"
            type="submit"
            form={FORM_ID}
            icon={CalendarPlus}
            disabled={isSaving}
          >
            {isSaving ? 'Создаём…' : 'Создать блок'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="app-stack">
        {scheduledLabel ? (
          <p className="rounded-md bg-success-soft px-3 py-2 text-[12px] leading-snug text-success">
            У задачи уже есть блок в расписании: {scheduledLabel}. Создание нового добавит ещё
            один временной слот.
          </p>
        ) : null}

        <TaskField label="Дата" htmlFor="task-schedule-date">
          <input
            id="task-schedule-date"
            className={TASK_FIELD_CLASSES}
            type="date"
            value={values.date}
            onChange={(event) => update('date', event.target.value)}
          />
        </TaskField>

        <div className="grid grid-cols-2 gap-3">
          <TaskField label="Начало" htmlFor="task-schedule-start">
            <input
              id="task-schedule-start"
              className={TASK_FIELD_CLASSES}
              type="time"
              step={300}
              value={values.startTime}
              onChange={(event) => update('startTime', event.target.value)}
            />
          </TaskField>

          <TaskField label="Окончание" htmlFor="task-schedule-end">
            <input
              id="task-schedule-end"
              className={TASK_FIELD_CLASSES}
              type="time"
              step={300}
              value={values.endTime}
              onChange={(event) => update('endTime', event.target.value)}
            />
          </TaskField>
        </div>

        <div className="space-y-1.5">
          <p id="task-schedule-category-label" className="text-[12px] font-medium text-ink-soft">
            Категория блока
          </p>
          <div
            role="radiogroup"
            aria-labelledby="task-schedule-category-label"
            className="flex flex-wrap gap-1.5"
          >
            {SCHEDULE_CATEGORIES.map((category) => {
              const isActive = values.category === category.id;

              return (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => update('category', category.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors',
                    isActive
                      ? 'border-transparent text-ink'
                      : 'border-line text-ink-soft hover:bg-surface-hover',
                  )}
                  style={
                    isActive
                      ? {
                          backgroundColor: `${category.color}26`,
                          boxShadow: `inset 0 0 0 1px ${category.color}`,
                        }
                      : undefined
                  }
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: category.color }}
                    aria-hidden
                  />
                  {category.label}
                </button>
              );
            })}
          </div>
        </div>

        <TaskField
          label="Напоминание о начале"
          htmlFor="task-schedule-reminder"
          hint="Напоминание расписания сработает, пока вкладка приложения открыта."
        >
          <select
            id="task-schedule-reminder"
            className={TASK_FIELD_CLASSES}
            value={reminderValue}
            onChange={(event) => {
              const next = event.target.value;
              update(
                'reminderMinutes',
                next === 'none' ? null : (Number(next) as ReminderMinutes),
              );
            }}
          >
            {REMINDER_OPTIONS.map((option) => (
              <option
                key={option.value === null ? 'none' : String(option.value)}
                value={option.value === null ? 'none' : String(option.value)}
              >
                {option.label}
              </option>
            ))}
          </select>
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

