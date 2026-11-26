import { isSameDay } from 'date-fns';
import { Bell, Check, Flame, Pencil } from 'lucide-react';

import { cn } from '@/lib/cn';
import {
  formatHabitReminderLabel,
  formatHabitStreak,
  getHabitColor,
  getHabitGoalLabel,
  getHabitIcon,
} from '@/services/habits/catalog';
import { formatHabitDateKey, isFutureHabitDay } from '@/services/habits/datetime';
import { getHabitEntryKey } from '@/services/habits/habitService';
import type { Habit, HabitStats } from '@/services/habits/types';

import { formatHabitDayTitle, formatHabitWeekdayShort } from '../utils';

interface HabitWeekMatrixProps {
  habits: Habit[];
  days: Date[];
  today: Date;
  completedKeys: Set<string>;
  statsById: Record<string, HabitStats>;
  onToggle: (habit: Habit, date: string) => void;
  onEdit: (habit: Habit) => void;
}

/** Матрица «привычки × дни недели» с отметкой выполнения одним кликом. */
export function HabitWeekMatrix({
  habits,
  days,
  today,
  completedKeys,
  statsById,
  onToggle,
  onEdit,
}: HabitWeekMatrixProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse">
        <caption className="sr-only">Матрица выполнения привычек на неделю</caption>

        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 min-w-[214px] border-r border-line bg-surface px-3 pb-2 text-left align-bottom"
            >
              <span className="text-[10.5px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
                Привычка
              </span>
            </th>

            {days.map((day) => {
              const isToday = isSameDay(day, today);

              return (
                <th
                  key={formatHabitDateKey(day)}
                  scope="col"
                  className="px-1 pb-2 text-center align-bottom"
                >
                  <span
                    className={cn(
                      'block text-[10px] font-medium uppercase',
                      isToday ? 'text-accent' : 'text-ink-muted',
                    )}
                  >
                    {formatHabitWeekdayShort(day)}
                  </span>
                  <span
                    className={cn(
                      'mt-1 inline-grid size-6 place-items-center rounded-full text-[12px] font-semibold tabular-nums',
                      isToday ? 'bg-accent text-accent-contrast' : 'text-ink-soft',
                    )}
                  >
                    {day.getDate()}
                  </span>
                </th>
              );
            })}

            <th scope="col" className="px-3 pb-2 text-right align-bottom">
              <span className="text-[10.5px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
                Серия
              </span>
            </th>
          </tr>
        </thead>

        <tbody className="app-divide">
          {habits.map((habit) => {
            const iconPreset = getHabitIcon(habit.icon);
            const color = getHabitColor(habit.color);
            const Icon = iconPreset.icon;
            const stats = statsById[habit.id];
            const weeklyTarget = habit.goal.type === 'daily' ? 7 : habit.goal.timesPerWeek;
            const weekDone = days.reduce((count, day) => {
              const key = getHabitEntryKey(habit.id, formatHabitDateKey(day));
              return completedKeys.has(key) ? count + 1 : count;
            }, 0);

            return (
              <tr key={habit.id}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 min-w-[214px] border-r border-line bg-surface px-3 py-2.5 text-left align-top font-normal"
                >
                  <div className="flex items-start gap-2">
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-md"
                      style={{ backgroundColor: `${color.value}1f`, color: color.value }}
                      aria-hidden
                    >
                      <Icon size={16} />
                    </span>

                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onEdit(habit)}
                        className="group flex max-w-full items-center gap-1 text-left"
                        aria-label={`Редактировать привычку «${habit.title}»`}
                      >
                        <span className="truncate text-[13px] font-medium text-ink transition-colors group-hover:text-accent">
                          {habit.title}
                        </span>
                        <Pencil
                          size={11}
                          className="shrink-0 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100"
                          aria-hidden
                        />
                      </button>

                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10.5px] text-ink-muted">
                        <span>{getHabitGoalLabel(habit.goal)}</span>
                        {habit.reminderTime ? (
                          <span
                            className="inline-flex items-center gap-0.5"
                            title={formatHabitReminderLabel(habit.reminderTime)}
                          >
                            <Bell size={10} aria-hidden /> {habit.reminderTime}
                          </span>
                        ) : null}
                      </p>

                      <p className="mt-1 text-[10.5px] text-ink-muted">
                        На неделе:{' '}
                        <span className="font-medium text-ink-soft tabular-nums">
                          {weekDone} из {weeklyTarget}
                        </span>
                      </p>
                    </div>
                  </div>
                </th>

                {days.map((day) => {
                  const dateKey = formatHabitDateKey(day);
                  const isDone = completedKeys.has(getHabitEntryKey(habit.id, dateKey));
                  const isToday = isSameDay(day, today);
                  const isFuture = isFutureHabitDay(day, today);

                  return (
                    <td key={dateKey} className="px-1 py-2.5 text-center align-middle">
                      <button
                        type="button"
                        disabled={isFuture}
                        aria-pressed={isDone}
                        aria-label={`${habit.title}, ${formatHabitDayTitle(day)}${
                          isDone ? ': выполнено' : ': не отмечено'
                        }`}
                        title={`${formatHabitDayTitle(day)}${isDone ? ' — выполнено' : ''}`}
                        onClick={() => onToggle(habit, dateKey)}
                        className={cn(
                          'mx-auto grid size-8 place-items-center rounded-md border transition-colors',
                          isDone
                            ? 'border-transparent text-white'
                            : 'border-line bg-surface hover:bg-surface-hover',
                          isToday && !isDone && 'border-accent',
                          isFuture && 'cursor-not-allowed border-dashed opacity-35',
                        )}
                        style={isDone ? { backgroundColor: color.value } : undefined}
                      >
                        {isDone ? <Check size={15} strokeWidth={3} aria-hidden /> : null}
                      </button>
                    </td>
                  );
                })}

                <td className="px-3 py-2.5 text-right align-middle whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-soft tabular-nums">
                    <Flame size={12} className="text-warning" aria-hidden />
                    {formatHabitStreak(stats.currentStreak, stats.streakUnit)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
