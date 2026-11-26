import { Check, CircleCheckBig, Clock, ListChecks, Plus, Repeat } from 'lucide-react';

import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import { getDeadlineInfo } from '@/modules/tasks/utils';
import { pluralize } from '@/lib/format';
import { getRoutinePeriod, getTaskPriority } from '@/services/tasks/catalog';
import type { Task } from '@/services/tasks/types';

import { DashboardActionLink, DashboardWidget, WidgetLoading } from './DashboardWidget';
import { getFocusTaskCount, getFocusTasks } from '../utils';

interface FocusTodayWidgetProps {
  tasks: Task[];
  now: Date;
  isLoading: boolean;
  onToggle: (task: Task) => void;
}

/** Виджет «Фокус дня»: рутины и задачи высокого приоритета с быстрой отметкой. */
export function FocusTodayWidget({ tasks, now, isLoading, onToggle }: FocusTodayWidgetProps) {
  const focusTasks = getFocusTasks(tasks, now);
  const focusCount = getFocusTaskCount(tasks, now);
  const hiddenCount = Math.max(0, focusCount - focusTasks.length);

  return (
    <DashboardWidget
      title="Фокус дня"
      description="Обязательные рутины и задачи высокого приоритета."
      icon={ListChecks}
      to="/tasks"
      linkLabel="Все задачи"
      badge={<StatusBadge tone="accent">{focusCount} в фокусе</StatusBadge>}
      footer={
        hiddenCount > 0
          ? `Ещё ${hiddenCount} ${pluralize(hiddenCount, 'пункт', 'пункта', 'пунктов')} — в разделе «Задачи».`
          : focusTasks.length > 0
            ? 'Отметка выполнения сохраняется сразу и сбрасывается по правилам рутины.'
            : undefined
      }
    >
      {isLoading ? (
        <WidgetLoading label="Загружаем задачи…" />
      ) : focusTasks.length === 0 ? (
        <div className="px-4 py-6">
          <EmptyState
            icon={tasks.length > 0 ? CircleCheckBig : ListChecks}
            title={
              tasks.length > 0 ? 'Фокус дня выполнен' : 'Фокус дня пока свободен'
            }
            description={
              tasks.length > 0
                ? 'Все рутины и задачи с высоким приоритетом на сегодня закрыты. Так держать!'
                : 'Добавьте рутину или задачу с высоким приоритетом — она появится здесь для быстрой отметки.'
            }
            action={
              <DashboardActionLink to="/tasks" icon={tasks.length > 0 ? ListChecks : Plus}>
                {tasks.length > 0 ? 'Открыть задачи' : 'Добавить задачу'}
              </DashboardActionLink>
            }
          />
        </div>
      ) : (
        <ul className="app-divide">
          {focusTasks.map(({ task }) => {
            const priority = getTaskPriority(task.priority);
            const routine = task.routine ? getRoutinePeriod(task.routine) : null;
            const deadline = getDeadlineInfo(task.deadline, now);

            return (
              <li key={task.id} className="app-row-pad app-section-pad">
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={false}
                    aria-label={`Отметить «${task.title}» выполненной`}
                    title="Отметить выполненной"
                    onClick={() => onToggle(task)}
                    className={cn(
                      'mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full border transition-colors',
                      'border-line-strong bg-surface text-transparent hover:border-accent hover:text-accent',
                    )}
                  >
                    <Check size={13} strokeWidth={3} aria-hidden />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-[13px] leading-snug font-medium text-ink">
                        {task.title}
                      </h3>

                      {routine ? (
                        <StatusBadge tone="accent" icon={Repeat}>
                          {routine.shortLabel}
                        </StatusBadge>
                      ) : (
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
                      )}

                      {deadline ? (
                        <StatusBadge tone={deadline.tone} icon={Clock}>
                          {deadline.text}
                        </StatusBadge>
                      ) : null}
                    </div>

                    {task.notes ? (
                      <p className="mt-1 line-clamp-1 text-[12px] leading-snug text-ink-muted">
                        {task.notes}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardWidget>
  );
}
