import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Activity, CalendarDays, ListChecks, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { pluralize } from '@/lib/format';
import { formatTodayLong, getGreeting } from '@/lib/date';

interface DashboardHeroProps {
  now: Date;
  eventsCount: number;
  focusCount: number;
  habitsDone: number;
  habitsTotal: number;
  paymentsCount: number;
  isLoading: boolean;
}

interface HeroStat {
  id: string;
  to: string;
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
}

/** Приветствие, текущая дата и краткая сводка по всем модулям. */
export function DashboardHero({
  now,
  eventsCount,
  focusCount,
  habitsDone,
  habitsTotal,
  paymentsCount,
  isLoading,
}: DashboardHeroProps) {
  const stats: HeroStat[] = [
    {
      id: 'schedule',
      to: '/schedule',
      label: 'События',
      value: isLoading ? '—' : String(eventsCount),
      hint: 'сегодня',
      icon: CalendarDays,
    },
    {
      id: 'tasks',
      to: '/tasks',
      label: 'Фокус',
      value: isLoading ? '—' : String(focusCount),
      hint: 'к выполнению',
      icon: ListChecks,
    },
    {
      id: 'habits',
      to: '/habits',
      label: 'Привычки',
      value: isLoading ? '—' : `${habitsDone}/${habitsTotal}`,
      hint: 'отмечено',
      icon: Activity,
    },
    {
      id: 'finance',
      to: '/finance',
      label: 'Списания',
      value: isLoading ? '—' : String(paymentsCount),
      hint: 'к оплате',
      icon: Wallet,
    },
  ];

  const summary: string[] = [];

  if (eventsCount > 0) {
    summary.push(
      `${eventsCount} ${pluralize(eventsCount, 'событие', 'события', 'событий')} в расписании`,
    );
  }

  if (focusCount > 0) {
    summary.push(
      `${focusCount} ${pluralize(focusCount, 'пункт', 'пункта', 'пунктов')} в фокусе`,
    );
  }

  if (habitsTotal > 0) {
    summary.push(`привычки: ${habitsDone} из ${habitsTotal}`);
  }

  if (paymentsCount > 0) {
    summary.push(
      `${paymentsCount} ${pluralize(paymentsCount, 'списание', 'списания', 'списаний')} к оплате`,
    );
  }

  const description = isLoading
    ? 'Собираем сводку дня…'
    : summary.length > 0
      ? `Сегодня: ${summary.join(' · ')}.`
      : 'На сегодня записей нет — хороший момент, чтобы спланировать день.';

  return (
    <section className="app-card relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-accent-soft blur-2xl"
        aria-hidden
      />

      <div className="app-card-pad relative">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
          {formatTodayLong(now)} · {format(now, 'HH:mm')}
        </p>

        <h1 className="mt-1.5 text-[23px] leading-tight font-semibold tracking-[-0.02em] text-ink sm:text-[30px]">
          {getGreeting(now)}!
        </h1>

        <p className="mt-2 max-w-2xl text-[13px] leading-snug text-ink-muted">{description}</p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <Link
                key={stat.id}
                to={stat.to}
                className="group flex items-center gap-2.5 rounded-lg border border-line bg-app px-3 py-2.5 transition-colors hover:border-accent hover:bg-surface-hover"
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-md bg-accent-soft text-accent"
                  aria-hidden
                >
                  <Icon size={15} strokeWidth={2} />
                </span>

                <span className="min-w-0">
                  <span className="block text-[10.5px] font-medium text-ink-muted">
                    {stat.label}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-baseline gap-x-1">
                    <span className="text-[15px] leading-tight font-semibold text-ink tabular-nums">
                      {stat.value}
                    </span>
                    <span className="text-[10px] text-ink-muted">{stat.hint}</span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
