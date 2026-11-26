import { Link } from 'react-router-dom';
import { CalendarDays, CalendarPlus, Repeat } from 'lucide-react';

import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRepeatOption, getScheduleCategory } from '@/services/schedule/catalog';
import { formatTimeRange } from '@/services/schedule/datetime';
import type { ScheduleEvent } from '@/services/schedule/types';

import { DashboardActionLink, DashboardWidget, WidgetLoading } from './DashboardWidget';
import { getTodayOccurrences, getUpcomingOccurrences } from '../utils';

interface ScheduleTodayWidgetProps {
  events: ScheduleEvent[];
  now: Date;
  isLoading: boolean;
}

/** Виджет «Сегодня в расписании»: ближайшие события дня. */
export function ScheduleTodayWidget({ events, now, isLoading }: ScheduleTodayWidgetProps) {
  const todayOccurrences = getTodayOccurrences(events, now);
  const upcoming = getUpcomingOccurrences(events, now);

  return (
    <DashboardWidget
      title="Сегодня в расписании"
      description="Ближайшие события и текущие блоки дня."
      icon={CalendarDays}
      to="/schedule"
      linkLabel="Расписание"
      badge={<StatusBadge tone="accent">{todayOccurrences.length} сегодня</StatusBadge>}
      footer={
        upcoming.length > 0
          ? 'Показаны ближайшие события до конца дня. Полный таймлайн — в «Расписании».'
          : undefined
      }
    >
      {isLoading ? (
        <WidgetLoading label="Загружаем события…" />
      ) : upcoming.length === 0 ? (
        <div className="px-4 py-6">
          <EmptyState
            icon={CalendarPlus}
            title={todayOccurrences.length === 0 ? 'На сегодня событий нет' : 'События дня завершились'}
            description={
              todayOccurrences.length === 0
                ? 'Создайте временной блок — он сразу появится в таймлайне дня и недели.'
                : 'Ближайших событий больше не осталось. Загляните в расписание, чтобы спланировать следующий день.'
            }
            action={
              <DashboardActionLink to="/schedule" icon={CalendarPlus}>
                Открыть расписание
              </DashboardActionLink>
            }
          />
        </div>
      ) : (
        <ul className="app-divide">
          {upcoming.map((occurrence) => {
            const event = occurrence.event;
            const category = getScheduleCategory(event.category);
            const isLive =
              now.getTime() >= occurrence.start.getTime() &&
              now.getTime() < occurrence.end.getTime();
            const timeRange = formatTimeRange(occurrence.start, occurrence.end);

            return (
              <li key={occurrence.key}>
                <Link
                  to="/schedule"
                  className="app-row-pad app-section-pad flex items-start gap-3 transition-colors hover:bg-surface-hover"
                >
                  <span
                    className="w-[4.75rem] shrink-0 border-l-[3px] pl-2.5"
                    style={{ borderColor: category.color }}
                  >
                    <span className="block text-[12.5px] leading-tight font-semibold text-ink tabular-nums">
                      {timeRange}
                    </span>
                    <span className="mt-0.5 block text-[10.5px] text-ink-muted">
                      {category.label}
                    </span>
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13px] leading-snug font-medium text-ink">
                        {event.title}
                      </span>

                      {isLive ? <StatusBadge tone="danger">Сейчас</StatusBadge> : null}

                      {event.repeat !== 'none' ? (
                        <StatusBadge tone="accent" icon={Repeat}>
                          {getRepeatOption(event.repeat).shortLabel}
                        </StatusBadge>
                      ) : null}
                    </span>

                    {event.description ? (
                      <span className="mt-1 line-clamp-1 block text-[12px] leading-snug text-ink-muted">
                        {event.description}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardWidget>
  );
}
