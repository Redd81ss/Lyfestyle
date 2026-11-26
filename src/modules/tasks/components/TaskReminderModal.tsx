import { useState, type FormEvent } from 'react';
import { Bell, BellOff } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Switch } from '@/components/ui/Switch';
import { DEFAULT_TASK_REMINDER_TIME, formatRoutineReminderLabel } from '@/services/tasks/catalog';
import {
  TASK_DATE_PATTERN,
  combineTaskDateTime,
  formatTaskDateKey,
} from '@/services/tasks/datetime';
import type { Task, TaskReminder } from '@/services/tasks/types';

import { TASK_FIELD_CLASSES, TaskField } from './TaskField';

const FORM_ID = 'task-reminder-form';

interface TaskReminderModalProps {
  task: Task;
  onClose: () => void;
  onSubmit: (reminder: TaskReminder | null) => Promise<void>;
}

/** Настройка напоминания: разовая дата для задачи или время для рутины. */
export function TaskReminderModal({ task, onClose, onSubmit }: TaskReminderModalProps) {
  const initial = task.reminder;
  const todayKey = formatTaskDateKey(new Date());
  const defaultDate =
    task.deadline && task.deadline >= todayKey ? task.deadline : todayKey;
  const [enabled, setEnabled] = useState(initial !== null);
  const [date, setDate] = useState(
    initial?.mode === 'once' ? initial.date : defaultDate,
  );
  const [time, setTime] = useState(initial?.time ?? DEFAULT_TASK_REMINDER_TIME);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isRoutine = task.routine !== null;
  const hasReminder = initial !== null;

  const save = async (reminder: TaskReminder | null): Promise<void> => {
    setError(null);
    setIsSaving(true);

    try {
      await onSubmit(reminder);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    if (!enabled) {
      await save(null);
      return;
    }

    if (isRoutine) {
      await save({ mode: 'period', time });
      return;
    }

    if (!TASK_DATE_PATTERN.test(date)) {
      setError('Укажите дату напоминания.');
      return;
    }

    const dueAt = combineTaskDateTime(date, time);

    if (!dueAt || dueAt.getTime() <= Date.now()) {
      setError('Выберите будущие дату и время напоминания.');
      return;
    }

    await save({ mode: 'once', date, time });
  };

  const description = isRoutine
    ? 'Рутина напомнит о себе в выбранное время в каждом периоде.'
    : 'Обычная задача напомнит один раз в выбранный момент.';

  return (
    <Modal
      open
      onClose={onClose}
      title={isRoutine ? 'Напоминание о рутине' : 'Напоминание о задаче'}
      description={description}
      footer={
        <>
          {hasReminder ? (
            <Button
              variant="danger"
              size="sm"
              icon={BellOff}
              onClick={() => void save(null)}
              disabled={isSaving}
            >
              Убрать
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} icon={Bell} disabled={isSaving}>
            {isSaving ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={(event) => void handleSubmit(event)} className="app-stack">
        <div className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-ink">Напоминать о задаче</p>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
              Внутренний тост появится всегда, системное уведомление — если разрешено браузером.
            </p>
          </div>
          <Switch
            checked={enabled}
            onChange={setEnabled}
            label="Включить напоминание о задаче"
          />
        </div>

        {enabled ? (
          <>
            {!isRoutine ? (
              <TaskField label="Дата напоминания" htmlFor="task-reminder-date">
                <input
                  id="task-reminder-date"
                  className={TASK_FIELD_CLASSES}
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </TaskField>
            ) : null}

            <TaskField
              label="Время"
              htmlFor="task-reminder-time"
              hint={
                task.routine
                  ? formatRoutineReminderLabel(task.routine, time)
                  : 'Напоминание сработает в этот день и час.'
              }
            >
              <input
                id="task-reminder-time"
                className={TASK_FIELD_CLASSES}
                type="time"
                step={300}
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </TaskField>

            <p className="text-[11px] leading-snug text-ink-muted">
              Выполненные задачи и рутины не напоминают о себе. Планировщик проверяет список каждые
              20 секунд, пока вкладка приложения открыта.
            </p>
          </>
        ) : (
          <p className="rounded-md bg-subtle px-3 py-2 text-[11.5px] leading-snug text-ink-muted">
            Напоминание выключено. Задачу можно вернуть в список напоминаний в любой момент.
          </p>
        )}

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
