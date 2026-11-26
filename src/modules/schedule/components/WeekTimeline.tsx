import { useEffect, useRef } from 'react';
import { addDays, eachDayOfInterval, format, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import { Plus } from 'lucide-react';

import { cn } from '@/lib/cn';
import { getOccurrencesForDay, layoutOccurrences } from '@/services/schedule/occurrences';
import type { ScheduleEvent, ScheduleOccurrence } from '@/services/schedule/types';
import { OccurrenceBlock } from './OccurrenceBlock';
import {
  DAY_HEIGHT,
  MINUTE_HEIGHT,
  buildSlots,
  minutesFromMidnight,
  type TimelineStep,
} from './timeline';

interface WeekTimelineProps {
  weekStart: Date;
  events: ScheduleEvent[];
  step: TimelineStep;
  now: Date;
  onSelectDay: (date: Date) => void;
  onCreateAt: (date: Date, startTime: string) => void;
  onSelectOccurrence: (occurrence: ScheduleOccurrence) => void;
}

/** Сетка недели: семь колонок с общими часами, липкой шапкой и индикатором текущего времени. */
export function WeekTimeline({
  weekStart,
  events,
  step,
  now,
  onSelectDay,
  onCreateAt,
  onSelectOccurrence,
}: WeekTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const days = eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });
  const slots = buildSlots(step);
  const slotHeight = step * MINUTE_HEIGHT;
  const weekKey = `${format(weekStart, 'yyyy-MM-dd')}-${step}`;

  useEffect(() => {
    const container = scrollRef.current;

    if (container) {
      container.scrollTop = 7 * 60 * MINUTE_HEIGHT;
    }
  }, [weekKey]);

  return (
    <div ref={scrollRef} className="max-h-[70vh] overflow-auto overscroll-contain">
      <div className="min-w-[820px]">
        <div className="sticky top-0 z-40 flex border-b border-line bg-surface">
          <div className="sticky left-0 z-50 w-12 shrink-0 border-r border-line bg-surface" aria-hidden />

          {days.map((day) => {
            const isToday = isSameDay(day, now);
            const count = getOccurrencesForDay(events, day).length;

            return (
              <button
                key={format(day, 'yyyy-MM-dd')}
                type="button"
                onClick={() => onSelectDay(day)}
                aria-label={`Открыть день ${format(day, 'd MMMM', { locale: ru })}`}
                className={cn(
                  'flex min-w-0 flex-1 flex-col items-center gap-0.5 border-l border-line px-1 py-2 transition-colors hover:bg-surface-hover',
                  isToday && 'bg-accent-soft',
                )}
              >
                <span className="text-[10px] font-medium tracking-[0.08em] text-ink-muted uppercase">
                  {format(day, 'EEEEEE', { locale: ru })}
                </span>
                <span
                  className={cn(
                    'text-[13.5px] leading-none font-semibold tabular-nums',
                    isToday ? 'text-accent' : 'text-ink',
                  )}
                >
                  {format(day, 'd')}
                </span>
                <span className="text-[9.5px] leading-none text-ink-muted tabular-nums">
                  {count > 0 ? count : '—'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex">
          <div
            className="sticky left-0 z-30 w-12 shrink-0 border-r border-line bg-surface"
            style={{ height: DAY_HEIGHT }}
            aria-hidden
          >
            {slots.map((slot) => (
              <div key={slot.minutes} className="relative" style={{ height: slotHeight }}>
                <span
                  className={cn(
                    'absolute -top-1.5 right-1 text-[10px] tabular-nums',
                    slot.isHour ? 'font-medium text-ink-soft' : 'text-ink-muted',
                  )}
                >
                  {slot.label}
                </span>
              </div>
            ))}
          </div>

          {days.map((day) => {
            const dayKey = format(day, 'yyyy-MM-dd');
            const positioned = layoutOccurrences(getOccurrencesForDay(events, day));
            const isToday = isSameDay(day, now);

            return (
              <div
                key={dayKey}
                className="relative min-w-0 flex-1 border-l border-line"
                style={{ height: DAY_HEIGHT }}
              >
                {slots.map((slot) => (
                  <button
                    key={slot.minutes}
                    type="button"
                    onClick={() => onCreateAt(day, slot.label)}
                    aria-label={`Создать событие ${format(day, 'd MMMM', { locale: ru })} в ${slot.label}`}
                    className="group absolute inset-x-0 flex justify-center border-t border-line transition-colors hover:bg-surface-hover"
                    style={{ top: slot.minutes * MINUTE_HEIGHT, height: slotHeight }}
                  >
                    <Plus
                      size={10}
                      aria-hidden
                      className="mt-0.5 text-accent opacity-0 transition-opacity group-hover:opacity-60"
                    />
                  </button>
                ))}

                {positioned.map(({ occurrence, column, columns }) => (
                  <OccurrenceBlock
                    key={occurrence.key}
                    occurrence={occurrence}
                    column={column}
                    columns={columns}
                    now={now}
                    variant="week"
                    onSelect={onSelectOccurrence}
                  />
                ))}

                {isToday ? (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-30"
                    style={{ top: minutesFromMidnight(now) * MINUTE_HEIGHT }}
                    aria-hidden
                  >
                    <div className="relative h-0.5 -translate-y-1/2 bg-danger">
                      <span className="absolute top-1/2 -left-0.5 size-1.5 -translate-y-1/2 rounded-full bg-danger" />
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
