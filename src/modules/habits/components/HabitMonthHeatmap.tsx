import { useMemo } from 'react';
import { isSameDay } from 'date-fns';
import { CalendarCheck, Flame } from 'lucide-react';

import { StatusBadge } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/cn';
import {
  HABIT_WEEKDAY_LABELS,
  formatHabitStreak,
  getHabitColor,
  getHabitGoalLabel,
  getHabitIcon,
} from '@/services/habits/catalog';
import {
  formatHabitDateKey,
  getHabitMonthColumns,
  isFutureHabitDay,
} from '@/services/habits/datetime';
import { getHabitEntryKey } from '@/services/habits/habitService';
import type { Habit, HabitStats } from '@/services/habits/types';

import { formatHabitDayTitle } from '../utils';

interface HabitMonthHeatmapProps {
  habits: Habit[];
  month: Date;
  today: Date;
  completedKeys: Set<string>;
  statsById: Record<string, HabitStats>;
  onToggle: (habit: Habit, date: string) => void;
  onEdit: (habit: Habit) => void;
}

/** Heatmap месяца в стиле GitHub: колонки недель, строки дней недели. */
export function HabitMonthHeatmap({
  habits,
  month,
  today,
  completedKeys,
  statsById,
  onToggle,
  onEdit,
}: HabitMonthHeatmapProps) {
  const columns = useMemo(() => getHabitMonthColumns(month), [month]);

  return (
    <div className="app-divide">
      {habits.map((habit) => {
        const color = getHabitColor(habit.color);
        const Icon = getHabitIcon(habit.icon).icon;
        const stats = statsById[habit.id];
        const doneInMonth = columns.reduce(
          (total, week) =>
            total +
            week.reduce((weekTotal, day) => {
              if (!day) {
                return weekTotal;
              }

              const key = getHabitEntryKey(habit.id, formatHabitDateKey(day));
              return completedKeys.has(key) ? weekTotal + 1 : weekTotal;
            }, 0),
          0,
        );

        return (
          <section key={habit.id} className="app-section-pad py-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onEdit(habit)}
                className="group flex min-w-0 items-center gap-2 text-left"
                aria-label={`Редактировать привычку «${habit.title}»`}
              >
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-md"
                  style={{ backgroundColor: `${color.value}1f`, color: color.value }}
                  aria-hidden
                >
                  <Icon size={15} />
                </span>

                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-ink transition-colors group-hover:text-accent">
                    {habit.title}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] text-ink-muted">
                    {getHabitGoalLabel(habit.goal)}
                    {habit.reminderTime ? ` · напоминание в ${habit.reminderTime}` : ''}
                  </span>
                </span>
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge tone="neutral" icon={Flame}>
                  {formatHabitStreak(stats.currentStreak, stats.streakUnit)}
                </StatusBadge>
                <StatusBadge tone="accent" icon={CalendarCheck}>
                  {doneInMonth} за месяц
                </StatusBadge>
              </div>
            </div>

            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              <div className="flex shrink-0 flex-col gap-1" aria-hidden>
                {HABIT_WEEKDAY_LABELS.map((label, index) => (
                  <span
                    key={label}
                    className="flex h-3.5 w-4 items-center text-[8px] leading-none text-ink-muted"
                  >
                    {index % 2 === 0 ? label : ''}
                  </span>
                ))}
              </div>

              {columns.map((week, weekIndex) => (
                <div key={weekIndex} className="flex shrink-0 flex-col gap-1">
                  {week.map((day, dayIndex) => {
                    if (!day) {
                      return (
                        <span
                          key={`empty-${weekIndex}-${dayIndex}`}
                          className="size-3.5"
                          aria-hidden
                        />
                      );
                    }

                    const dateKey = formatHabitDateKey(day);
                    const isDone = completedKeys.has(getHabitEntryKey(habit.id, dateKey));
                    const isToday = isSameDay(day, today);
                    const isFuture = isFutureHabitDay(day, today);
                    const title = `${formatHabitDayTitle(day)}${
                      isDone ? ' — выполнено' : isFuture ? '' : ' — не отмечено'
                    }`;

                    return (
                      <button
                        key={dateKey}
                        type="button"
                        disabled={isFuture}
                        aria-pressed={isDone}
                        aria-label={`${habit.title}, ${formatHabitDayTitle(day)}${
                          isDone ? ': выполнено' : ': не отмечено'
                        }`}
                        title={title}
                        onClick={() => onToggle(habit, dateKey)}
                        className={cn(
                          'size-3.5 rounded-[3px] transition-transform',
                          !isDone && 'bg-subtle',
                          !isFuture && 'hover:scale-125',
                          isToday && 'ring-2 ring-[var(--accent-ring)]',
                          isFuture && 'cursor-not-allowed opacity-40',
                        )}
                        style={isDone ? { backgroundColor: color.value } : undefined}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
