import { Bell, CalendarCheck, Flame, Pencil, Trophy } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  formatHabitReminderLabel,
  formatHabitStreak,
  getHabitColor,
  getHabitGoalLabel,
  getHabitIcon,
} from '@/services/habits/catalog';
import type { Habit, HabitStats } from '@/services/habits/types';

interface HabitStatsListProps {
  habits: Habit[];
  statsById: Record<string, HabitStats>;
  onEdit: (habit: Habit) => void;
}

/** Карточки статистики: текущая и лучшая серии, процент выполнения за месяц. */
export function HabitStatsList({ habits, statsById, onEdit }: HabitStatsListProps) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {habits.map((habit) => {
        const color = getHabitColor(habit.color);
        const Icon = getHabitIcon(habit.icon).icon;
        const stats = statsById[habit.id];

        return (
          <Card key={habit.id} className="app-card-pad">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-md"
                  style={{ backgroundColor: `${color.value}1f`, color: color.value }}
                  aria-hidden
                >
                  <Icon size={16} />
                </span>

                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-ink">{habit.title}</p>
                  <p className="mt-0.5 text-[10.5px] text-ink-muted">
                    {getHabitGoalLabel(habit.goal)}
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                variant="ghost"
                icon={Pencil}
                aria-label={`Редактировать привычку «${habit.title}»`}
                onClick={() => onEdit(habit)}
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-md border border-line px-2.5 py-2">
                <p className="flex items-center gap-1 text-[10.5px] font-medium text-ink-muted">
                  <Flame size={11} className="text-warning" aria-hidden />
                  Текущая серия
                </p>
                <p className="mt-0.5 text-[15px] leading-tight font-semibold text-ink tabular-nums">
                  {formatHabitStreak(stats.currentStreak, stats.streakUnit)}
                </p>
              </div>

              <div className="rounded-md border border-line px-2.5 py-2">
                <p className="flex items-center gap-1 text-[10.5px] font-medium text-ink-muted">
                  <Trophy size={11} className="text-accent" aria-hidden />
                  Лучшая серия
                </p>
                <p className="mt-0.5 text-[15px] leading-tight font-semibold text-ink tabular-nums">
                  {formatHabitStreak(stats.bestStreak, stats.streakUnit)}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="flex items-center gap-1 text-ink-soft">
                  <CalendarCheck size={12} aria-hidden />
                  Выполнение за месяц
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  {stats.monthPercent}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={`Выполнение привычки «${habit.title}» за месяц`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={stats.monthPercent}
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle"
              >
                <span
                  className="block h-full rounded-full transition-[width] duration-300"
                  style={{
                    width: `${stats.monthPercent}%`,
                    backgroundColor: color.value,
                  }}
                />
              </div>

              <p className="mt-1.5 text-[10.5px] text-ink-muted">
                {stats.monthDone} из {stats.monthTarget} отметок · {getHabitGoalLabel(habit.goal)}
              </p>
            </div>

            {habit.reminderTime ? (
              <p className="mt-2 inline-flex items-center gap-1 text-[10.5px] text-ink-muted">
                <Bell size={11} aria-hidden />
                {formatHabitReminderLabel(habit.reminderTime)}
              </p>
            ) : null}

            {stats.totalCompletions === 0 ? (
              <p className="mt-1 text-[10.5px] text-ink-muted">
                Отметьте первый день — статистика начнёт расти.
              </p>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
