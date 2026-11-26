import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Switch } from '@/components/ui/Switch';
import { cn } from '@/lib/cn';
import {
  DEFAULT_HABIT_REMINDER_TIME,
  HABIT_GOAL_PRESETS,
  HABIT_MAX_TIMES_PER_WEEK,
  formatHabitReminderLabel,
  getHabitGoalHint,
} from '@/services/habits/catalog';
import { HABIT_TIME_PATTERN } from '@/services/habits/datetime';
import type { HabitGoalType, HabitInput } from '@/services/habits/types';
import type { SelectOption } from '@/types';

import { HABIT_FIELD_CLASSES, HabitField } from './HabitField';
import { HabitStylePicker } from './HabitStylePicker';

const FORM_ID = 'habit-editor-form';

const GOAL_OPTIONS: SelectOption<HabitGoalType>[] = HABIT_GOAL_PRESETS.map((preset) => ({
  value: preset.id,
  label: preset.label,
}));

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseWeeklyTarget(value: string): number {
  const parsed = Number.parseInt(value, 10);
  return clamp(Number.isFinite(parsed) ? parsed : 1, 1, HABIT_MAX_TIMES_PER_WEEK);
}

interface HabitFormProps {
  mode: 'create' | 'edit';
  initial: HabitInput;
  onClose: () => void;
  onSubmit: (input: HabitInput) => Promise<void>;
  onDelete?: () => void;
}

/** Форма создания и редактирования привычки. */
export function HabitForm({ mode, initial, onClose, onSubmit, onDelete }: HabitFormProps) {
  const [values, setValues] = useState<HabitInput>(initial);
  const [weeklyCount, setWeeklyCount] = useState(
    initial.goal.type === 'weekly' ? String(initial.goal.timesPerWeek) : '3',
  );
  const [reminderEnabled, setReminderEnabled] = useState(initial.reminderTime !== null);
  const [reminderTime, setReminderTime] = useState(
    initial.reminderTime ?? DEFAULT_HABIT_REMINDER_TIME,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleGoalTypeChange = (type: HabitGoalType): void => {
    setValues((current) => ({
      ...current,
      goal: {
        type,
        timesPerWeek:
          type === 'daily' ? HABIT_MAX_TIMES_PER_WEEK : parseWeeklyTarget(weeklyCount),
      },
    }));
  };

  const handleWeeklyCountChange = (raw: string): void => {
    setWeeklyCount(raw);
    const parsed = Number.parseInt(raw, 10);

    if (Number.isFinite(parsed)) {
      setValues((current) => ({
        ...current,
        goal: { type: 'weekly', timesPerWeek: clamp(parsed, 1, HABIT_MAX_TIMES_PER_WEEK) },
      }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const title = values.title.trim();

    if (!title) {
      setError('Введите название привычки.');
      return;
    }

    if (reminderEnabled && !HABIT_TIME_PATTERN.test(reminderTime)) {
      setError('Укажите корректное время напоминания.');
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await onSubmit({
        ...values,
        title,
        goal: {
          type: values.goal.type,
          timesPerWeek:
            values.goal.type === 'daily'
              ? HABIT_MAX_TIMES_PER_WEEK
              : parseWeeklyTarget(weeklyCount),
        },
        reminderTime: reminderEnabled ? reminderTime : null,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'create' ? 'Новая привычка' : 'Редактировать привычку'}
      description={
        mode === 'create'
          ? 'Выберите оформление, цель и время напоминания — отметить выполнение можно одним кликом.'
          : 'Измените цель, оформление или время напоминания. Отметки сохранятся.'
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
        <HabitField label="Название" htmlFor="habit-title">
          <input
            id="habit-title"
            className={HABIT_FIELD_CLASSES}
            type="text"
            value={values.title}
            maxLength={80}
            placeholder="Например, выпить 2 литра воды"
            autoFocus
            onChange={(event) =>
              setValues((current) => ({ ...current, title: event.target.value }))
            }
          />
        </HabitField>

        <HabitStylePicker
          icon={values.icon}
          color={values.color}
          onIconChange={(icon) => setValues((current) => ({ ...current, icon }))}
          onColorChange={(color) => setValues((current) => ({ ...current, color }))}
        />

        <div className="space-y-1.5">
          <p className="text-[12px] font-medium text-ink-soft">Цель</p>
          <SegmentedControl
            label="Цель привычки"
            value={values.goal.type}
            options={GOAL_OPTIONS}
            onChange={handleGoalTypeChange}
          />
          <p className="text-[11px] leading-snug text-ink-muted">
            {getHabitGoalHint(values.goal)}
          </p>
        </div>

        {values.goal.type === 'weekly' ? (
          <HabitField
            label="Сколько раз в неделю"
            htmlFor="habit-times-per-week"
            hint="Неделя начинается с понедельника. Серия засчитывается, когда цель недели выполнена."
          >
            <input
              id="habit-times-per-week"
              className={cn(HABIT_FIELD_CLASSES, 'max-w-28')}
              type="number"
              min={1}
              max={HABIT_MAX_TIMES_PER_WEEK}
              step={1}
              value={weeklyCount}
              onChange={(event) => handleWeeklyCountChange(event.target.value)}
            />
          </HabitField>
        ) : null}

        <div className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-ink">Напоминание</p>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
              Если привычка ещё не отмечена сегодня, приложение напомнит в выбранное время.
            </p>
          </div>
          <Switch
            checked={reminderEnabled}
            onChange={setReminderEnabled}
            label="Напоминание о привычке"
          />
        </div>

        {reminderEnabled ? (
          <HabitField
            label="Время напоминания"
            htmlFor="habit-reminder-time"
            hint={formatHabitReminderLabel(reminderTime)}
          >
            <input
              id="habit-reminder-time"
              className={HABIT_FIELD_CLASSES}
              type="time"
              step={300}
              value={reminderTime}
              onChange={(event) => setReminderTime(event.target.value)}
            />
          </HabitField>
        ) : null}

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
