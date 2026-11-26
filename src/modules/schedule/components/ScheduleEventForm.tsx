import { useState, type FormEvent, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { REMINDER_OPTIONS, REPEAT_OPTIONS, SCHEDULE_CATEGORIES } from '@/services/schedule/catalog';
import { EVENT_DATE_PATTERN, toMinutes } from '@/services/schedule/datetime';
import type { ReminderMinutes, RepeatRule, ScheduleEventInput } from '@/services/schedule/types';

const FORM_ID = 'schedule-event-form';

const FIELD_CLASSES =
  'app-control-h w-full rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink transition-colors placeholder:text-ink-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)]';

const TEXTAREA_CLASSES =
  'min-h-20 w-full resize-y rounded-md border border-line bg-surface px-2.5 py-2 text-[13px] text-ink transition-colors placeholder:text-ink-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)]';

const LABEL_CLASSES = 'text-[12px] font-medium text-ink-soft';

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}

function Field({ label, htmlFor, hint, children }: FieldProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className={LABEL_CLASSES}>
        {label}
      </label>
      {children}
      {hint ? <p className="text-[11px] leading-snug text-ink-muted">{hint}</p> : null}
    </div>
  );
}

interface ScheduleEventFormProps {
  mode: 'create' | 'edit';
  initial: ScheduleEventInput;
  onClose: () => void;
  onSubmit: (input: ScheduleEventInput) => Promise<void>;
  onDelete?: () => void;
}

/** Форма создания и редактирования временного блока. */
export function ScheduleEventForm({
  mode,
  initial,
  onClose,
  onSubmit,
  onDelete,
}: ScheduleEventFormProps) {
  const [values, setValues] = useState<ScheduleEventInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const update = <K extends keyof ScheduleEventInput>(
    key: K,
    value: ScheduleEventInput[K],
  ): void => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = values.title.trim();

    if (!title) {
      setError('Введите название события.');
      return;
    }

    if (!EVENT_DATE_PATTERN.test(values.date)) {
      setError('Укажите дату события.');
      return;
    }

    if (toMinutes(values.endTime) <= toMinutes(values.startTime)) {
      setError('Время окончания должно быть позже времени начала.');
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await onSubmit({ ...values, title, description: values.description.trim() });
    } finally {
      setIsSaving(false);
    }
  };

  const reminderValue = values.reminderMinutes === null ? 'none' : String(values.reminderMinutes);

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'create' ? 'Новое событие' : 'Редактировать событие'}
      description={
        mode === 'edit' && values.repeat !== 'none'
          ? 'Событие повторяется: изменения применятся ко всем датам.'
          : 'Временной блок появится в сетке дня и недели.'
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
            {isSaving ? 'Сохраняем…' : mode === 'create' ? 'Создать событие' : 'Сохранить'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="app-stack">
        <Field label="Название" htmlFor="event-title">
          <input
            id="event-title"
            className={FIELD_CLASSES}
            type="text"
            value={values.title}
            maxLength={80}
            placeholder="Например, планёрка команды"
            autoFocus
            onChange={(event) => update('title', event.target.value)}
          />
        </Field>

        <Field label="Дата" htmlFor="event-date">
          <input
            id="event-date"
            className={FIELD_CLASSES}
            type="date"
            value={values.date}
            onChange={(event) => update('date', event.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Начало" htmlFor="event-start">
            <input
              id="event-start"
              className={FIELD_CLASSES}
              type="time"
              step={300}
              value={values.startTime}
              onChange={(event) => update('startTime', event.target.value)}
            />
          </Field>

          <Field label="Окончание" htmlFor="event-end">
            <input
              id="event-end"
              className={FIELD_CLASSES}
              type="time"
              step={300}
              value={values.endTime}
              onChange={(event) => update('endTime', event.target.value)}
            />
          </Field>
        </div>

        <div className="space-y-1.5">
          <p id="event-category-label" className={LABEL_CLASSES}>
            Категория
          </p>
          <div
            role="radiogroup"
            aria-labelledby="event-category-label"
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

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Повторение" htmlFor="event-repeat">
            <select
              id="event-repeat"
              className={FIELD_CLASSES}
              value={values.repeat}
              onChange={(event) => update('repeat', event.target.value as RepeatRule)}
            >
              {REPEAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Напоминание"
            htmlFor="event-reminder"
            hint="Планировщик работает, пока вкладка приложения открыта."
          >
            <select
              id="event-reminder"
              className={FIELD_CLASSES}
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
          </Field>
        </div>

        <Field label="Описание" htmlFor="event-description">
          <textarea
            id="event-description"
            className={TEXTAREA_CLASSES}
            value={values.description}
            rows={3}
            maxLength={400}
            placeholder="Детали, ссылка на встречу, заметки"
            onChange={(event) => update('description', event.target.value)}
          />
        </Field>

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
