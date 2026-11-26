import { Bell, CalendarPlus, Pencil, Repeat, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getReminderLabel, getRepeatOption, getScheduleCategory } from '@/services/schedule/catalog';
import { formatTimeRange } from '@/services/schedule/datetime';
import { getOccurrencesForDay } from '@/services/schedule/occurrences';
import type { ScheduleEvent } from '@/services/schedule/types';

interface DayEventListProps {
  date: Date;
  events: ScheduleEvent[];
  now: Date;
  onCreate: () => void;
  onEdit: (event: ScheduleEvent) => void;
  onDelete: (event: ScheduleEvent) => void;
}

/** Список событий выбранного дня — альтернативный вид для узких экранов. */
export function DayEventList({ date, events, now, onCreate, onEdit, onDelete }: DayEventListProps) {
  const occurrences = getOccurrencesForDay(events, date);

  if (occurrences.length === 0) {
    return (
      <div className="px-4 py-8">
        <EmptyState
          icon={CalendarPlus}
          title="На этот день событий нет"
          description="Создайте первый временной блок — он сразу появится в сетке дня и недели."
          action={
            <Button variant="primary" size="sm" icon={CalendarPlus} onClick={onCreate}>
              Создать событие
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ul className="app-divide">
      {occurrences.map((occurrence) => {
        const event = occurrence.event;
        const category = getScheduleCategory(event.category);
        const isLive =
          now.getTime() >= occurrence.start.getTime() &&
          now.getTime() < occurrence.end.getTime();

        return (
          <li key={occurrence.key} className="app-row-pad app-section-pad">
            <div className="flex items-start gap-3">
              <div
                className="w-[4.75rem] shrink-0 border-l-[3px] pl-2.5"
                style={{ borderColor: category.color }}
              >
                <p className="text-[12.5px] font-semibold text-ink tabular-nums">
                  {formatTimeRange(occurrence.start, occurrence.end)}
                </p>
                <p className="text-[10.5px] text-ink-muted">{category.label}</p>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-[13.5px] leading-snug font-medium text-ink">{event.title}</h3>
                  {isLive ? <StatusBadge tone="danger">Сейчас</StatusBadge> : null}
                  {event.repeat !== 'none' ? (
                    <StatusBadge tone="accent" icon={Repeat}>
                      {getRepeatOption(event.repeat).shortLabel}
                    </StatusBadge>
                  ) : null}
                  {event.reminderMinutes !== null ? (
                    <StatusBadge tone="neutral" icon={Bell}>
                      {getReminderLabel(event.reminderMinutes)}
                    </StatusBadge>
                  ) : null}
                </div>

                {event.description ? (
                  <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-ink-muted">
                    {event.description}
                  </p>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  aria-label={`Изменить событие «${event.title}»`}
                  className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                >
                  <Pencil size={14} aria-hidden />
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(event)}
                  aria-label={`Удалить событие «${event.title}»`}
                  className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 size={14} aria-hidden />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
