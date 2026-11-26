import { Activity, Check, Flame, Plus } from 'lucide-react';

import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import {
  formatHabitReminderLabel,
  formatHabitStreak,
  getHabitColor,
  getHabitGoalLabel,
  getHabitIcon,
} from '@/services/habits/catalog';
import { formatHabitDateKey } from '@/services/habits/datetime';
import { calculateHabitStats } from '@/services/habits/statistics';
import type { Habit, HabitEntry } from '@/services/habits/types';

import { DashboardActionLink, DashboardWidget, WidgetLoading } from './DashboardWidget';
import { getHabitTodayProgress, getTodayHabitStates } from '../utils';

interface HabitsTodayWidgetProps {
  habits: Habit[];
  entries: HabitEntry[];
  now: Date;
  isLoading: boolean;
  onToggle: (habitId: string, date: string) => void;
}

/** Виджет «Привычки на сегодня»: быстрый чек-лист с сериями. */
export function HabitsTodayWidget({
  habits,
  entries,
  now,
  isLoading,
  onToggle,
}: HabitsTodayWidgetProps) {
  const states = getTodayHabitStates(habits, entries, now);
  const progress = getHabitTodayProgress(states);
  const todayKey = formatHabitDateKey(now);

  return (
    <DashboardWidget
      title="Привычки на сегодня"
      description="Отмечайте выполнение одним кликом."
      icon={Activity}
      to="/habits"
      linkLabel="Трекер привычек"
      badge={
        <StatusBadge tone={progress.done === progress.total && progress.total > 0 ? 'success' : 'accent'}>
          {progress.done} из {progress.total}
        </StatusBadge>
      }
      footer={
        states.length > 0
          ? 'Серия считается по правилам привычки: ежедневная — в днях, «N раз в неделю» — в неделях.'
          : undefined
      }
    >
      {isLoading ? (
        <WidgetLoading label="Загружаем привычки…" />
      ) : states.length === 0 ? (
        <div className="px-4 py-6">
          <EmptyState
            icon={Activity}
            title="Привычек пока нет"
            description="Создайте первую привычку — она появится в этом чек-листе каждое утро."
            action={
              <DashboardActionLink to="/habits" icon={Plus}>
                Добавить привычку
              </DashboardActionLink>
            }
          />
        </div>
      ) : (
        <>
          <div className="app-section-pad border-b border-line py-2.5">
            <div
              role="progressbar"
              aria-label="Выполнение привычек сегодня"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percent}
              className="h-1.5 overflow-hidden rounded-full bg-subtle"
            >
              <span
                className={cn(
                  'block h-full rounded-full transition-[width] duration-300',
                  progress.percent === 100 ? 'bg-success' : 'bg-accent',
                )}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>

          <ul className="app-divide">
            {states.map(({ habit, done }) => {
              const iconPreset = getHabitIcon(habit.icon);
              const color = getHabitColor(habit.color);
              const Icon = iconPreset.icon;
              const stats = calculateHabitStats(habit, entries, now);

              return (
                <li key={habit.id} className="app-row-pad app-section-pad">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-md"
                      style={{ backgroundColor: `${color.value}1f`, color: color.value }}
                      aria-hidden
                    >
                      <Icon size={15} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'text-[13px] leading-snug font-medium text-ink',
                          done && 'text-ink-muted line-through',
                        )}
                      >
                        {habit.title}
                      </p>

                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10.5px] text-ink-muted">
                        <span>{getHabitGoalLabel(habit.goal)}</span>

                        {stats.currentStreak > 0 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Flame size={10} className="text-warning" aria-hidden />
                            {formatHabitStreak(stats.currentStreak, stats.streakUnit)}
                          </span>
                        ) : null}

                        {habit.reminderTime ? (
                          <span title={formatHabitReminderLabel(habit.reminderTime)}>
                            Напоминание в {habit.reminderTime}
                          </span>
                        ) : null}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={
                        done
                          ? `Снять отметку «${habit.title}» за сегодня`
                          : `Отметить «${habit.title}» выполненной сегодня`
                      }
                      onClick={() => onToggle(habit.id, todayKey)}
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-md border transition-colors',
                        done
                          ? 'border-transparent text-white'
                          : 'border-line-strong bg-surface text-transparent hover:border-accent hover:text-accent',
                      )}
                      style={done ? { backgroundColor: color.value } : undefined}
                    >
                      <Check size={15} strokeWidth={3} aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </DashboardWidget>
  );
}
