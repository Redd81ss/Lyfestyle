import { Bell, CalendarCheck2, CalendarPlus, Check, Clock, Pencil, Repeat, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import {
  formatTaskReminderLabel,
  getRoutinePeriod,
  getTaskPriority,
} from '@/services/tasks/catalog';
import { isTaskCompleted } from '@/services/tasks/datetime';
import type { Task } from '@/services/tasks/types';

import { formatScheduledMoment, getDeadlineInfo } from '../utils';

export interface TaskItemHandlers {
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onSchedule: (task: Task) => void;
  onReminder: (task: Task) => void;
}

interface TaskItemProps extends TaskItemHandlers {
  task: Task;
  now: Date;
}

/** Строка списка задач: рутины и обычные задачи с бейджами и быстрыми действиями. */
export function TaskItem({
  task,
  now,
  onToggle,
  onEdit,
  onDelete,
  onSchedule,
  onReminder,
}: TaskItemProps) {
  const isCompleted = isTaskCompleted(task, now);
  const priority = getTaskPriority(task.priority);
  const deadline = isCompleted ? null : getDeadlineInfo(task.deadline, now);
  const routine = task.routine ? getRoutinePeriod(task.routine) : null;
  const reminderLabel = task.reminder ? formatTaskReminderLabel(task.reminder, task.routine) : null;
  const scheduledLabel = formatScheduledMoment(task.scheduledFor);

  return (
    <li className="app-row-pad app-section-pad">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={isCompleted}
            aria-label={
              isCompleted
                ? `Отменить выполнение «${task.title}»`
                : `Отметить выполненной «${task.title}»`
            }
            onClick={() => onToggle(task)}
            className={cn(
              'mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full border transition-colors',
              isCompleted
                ? 'border-success bg-success-soft text-success'
                : 'border-line-strong bg-surface text-transparent hover:border-accent hover:text-accent',
            )}
          >
            <Check size={13} strokeWidth={3} aria-hidden />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3
                className={cn(
                  'text-[13.5px] leading-snug font-medium text-ink',
                  isCompleted && 'text-ink-muted line-through',
                )}
              >
                {task.title}
              </h3>

              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap"
                style={{ backgroundColor: `${priority.color}1f`, color: priority.color }}
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: priority.color }}
                  aria-hidden
                />
                {priority.label}
              </span>

              {routine ? (
                <StatusBadge tone="accent" icon={Repeat}>
                  {routine.label}
                </StatusBadge>
              ) : null}

              {deadline ? (
                <StatusBadge tone={deadline.tone} icon={Clock}>
                  {deadline.text}
                </StatusBadge>
              ) : null}

              {reminderLabel ? (
                <StatusBadge tone="neutral" icon={Bell}>
                  {reminderLabel}
                </StatusBadge>
              ) : null}

              {scheduledLabel ? (
                <StatusBadge tone="success" icon={CalendarCheck2}>
                  Запланировано: {scheduledLabel}
                </StatusBadge>
              ) : null}
            </div>

            {task.notes ? (
              <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-ink-muted">
                {task.notes}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-wrap items-center gap-1 sm:w-auto sm:justify-end">
          <Button
            size="sm"
            variant="secondary"
            icon={CalendarPlus}
            className="flex-1 justify-center sm:flex-none"
            aria-label={`Запланировать «${task.title}» в расписание`}
            title="Запланировать в расписание"
            onClick={() => onSchedule(task)}
          >
            Запланировать
          </Button>

          <button
            type="button"
            onClick={() => onReminder(task)}
            aria-label={`Настроить напоминание для «${task.title}»`}
            title="Настроить напоминание"
            aria-pressed={task.reminder !== null}
            className={cn(
              'grid size-8 place-items-center rounded-md transition-colors',
              task.reminder
                ? 'bg-accent-soft text-accent'
                : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
            )}
          >
            <Bell size={14} aria-hidden />
          </button>

          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Изменить «${task.title}»`}
            title="Редактировать"
            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
          >
            <Pencil size={14} aria-hidden />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Удалить «${task.title}»`}
            title="Удалить"
            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 size={14} aria-hidden />
          </button>
        </div>
      </div>
    </li>
  );
}
