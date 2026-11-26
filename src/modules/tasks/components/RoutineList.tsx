import { Repeat } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { getRoutinePeriod } from '@/services/tasks/catalog';
import { isTaskCompleted } from '@/services/tasks/datetime';
import type { Task } from '@/services/tasks/types';

import { getRoutineProgress } from '../utils';
import { TaskItem } from './TaskItem';
import type { TaskItemHandlers } from './TaskItem';

interface RoutineListProps extends TaskItemHandlers {
  routines: Task[];
  now: Date;
  onCreate: () => void;
}

interface RoutineGroupProps extends TaskItemHandlers {
  title: string;
  hint: string;
  items: Task[];
  now: Date;
  withBorder?: boolean;
}

function RoutineGroup({
  title,
  hint,
  items,
  now,
  withBorder = false,
  ...handlers
}: RoutineGroupProps) {
  if (items.length === 0) {
    return null;
  }

  const done = items.filter((item) => isTaskCompleted(item, now)).length;

  return (
    <section className={cn(withBorder && 'border-t border-line')}>
      <header className="app-section-head flex flex-wrap items-center justify-between gap-1.5">
        <div className="min-w-0">
          <h2 className="text-[13px] font-medium text-ink">{title}</h2>
          <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">{hint}</p>
        </div>
        <span className="text-[11.5px] font-medium text-ink-muted tabular-nums">
          {done} из {items.length}
        </span>
      </header>

      <ul className="app-divide">
        {items.map((routine) => (
          <TaskItem
            key={routine.id}
            task={routine}
            now={now}
            {...handlers}
          />
        ))}
      </ul>
    </section>
  );
}

/** Вкладка обязательных рутин: прогресс периода и группы по частоте. */
export function RoutineList({ routines, now, onCreate, ...handlers }: RoutineListProps) {
  if (routines.length === 0) {
    return (
      <div className="px-4 py-8">
        <EmptyState
          icon={Repeat}
          title="Обязательных рутин пока нет"
          description="Добавьте ежедневные или еженедельные действия — приложение будет автоматически сбрасывать отметки в начале периода."
          action={
            <Button variant="primary" size="sm" icon={Repeat} onClick={onCreate}>
              Добавить рутину
            </Button>
          }
        />
      </div>
    );
  }

  const progress = getRoutineProgress(routines, now);
  const daily = routines.filter((routine) => routine.routine === 'daily');
  const weekly = routines.filter((routine) => routine.routine === 'weekly');

  return (
    <>
      <div className="app-section-pad border-b border-line py-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <p className="text-[12.5px] font-medium text-ink">Прогресс текущего периода</p>
          <p className="text-[12px] font-semibold text-ink tabular-nums">
            {progress.done} из {progress.total} · {progress.percent}%
          </p>
        </div>

        <div
          role="progressbar"
          aria-label="Выполнение рутин"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle"
        >
          <span
            className={cn(
              'block h-full rounded-full transition-[width] duration-300',
              progress.percent === 100 ? 'bg-success' : 'bg-accent',
            )}
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <p className="mt-2 text-[11px] leading-snug text-ink-muted">
          Ежедневные рутины сбрасываются в 00:00, еженедельные — в понедельник. Отметки
          сохраняются автоматически.
        </p>
      </div>

      <RoutineGroup
        title={getRoutinePeriod('daily').label}
        hint={getRoutinePeriod('daily').hint}
        items={daily}
        now={now}
        {...handlers}
      />

      <RoutineGroup
        title={getRoutinePeriod('weekly').label}
        hint={getRoutinePeriod('weekly').hint}
        items={weekly}
        now={now}
        withBorder={daily.length > 0}
        {...handlers}
      />
    </>
  );
}
