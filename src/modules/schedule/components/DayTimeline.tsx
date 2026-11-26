import { useEffect, useRef } from 'react';
import { isSameDay } from 'date-fns';
import { Plus } from 'lucide-react';

import { cn } from '@/lib/cn';
import { formatEventDateKey, formatTime } from '@/services/schedule/datetime';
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

interface DayTimelineProps {
  date: Date;
  events: ScheduleEvent[];
  step: TimelineStep;
  now: Date;
  onCreateAt: (startTime: string) => void;
  onSelectOccurrence: (occurrence: ScheduleOccurrence) => void;
}

/** Сетка одного дня: слоты с шагом 30/60 минут, блоки событий и индикатор текущего времени. */
export function DayTimeline({
  date,
  events,
  step,
  now,
  onCreateAt,
  onSelectOccurrence,
}: DayTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const slots = buildSlots(step);
  const slotHeight = step * MINUTE_HEIGHT;
  const occurrences = getOccurrencesForDay(events, date);
  const positioned = layoutOccurrences(occurrences);
  const isToday = isSameDay(date, now);
  const dateKey = formatEventDateKey(date);

  useEffect(() => {
    const container = scrollRef.current;

    if (!container) {
      return;
    }

    const firstOccurrence = occurrences[0];
    const firstMinutes = firstOccurrence ? minutesFromMidnight(firstOccurrence.start) : null;
    const nowMinutes = new Date().getHours() * 60;
    const fallback = isSameDay(date, new Date()) ? nowMinutes : 7 * 60;
    const target = Math.max((firstMinutes ?? fallback) - 60, 0);

    container.scrollTop = target * MINUTE_HEIGHT;
    // Прокрутка нужна только при смене дня: при обновлении now не дёргаем вид.
  }, [dateKey]);

  return (
    <div ref={scrollRef} className="max-h-[68vh] overflow-y-auto overscroll-contain">
      <div className="flex" style={{ height: DAY_HEIGHT }}>
        <div className="w-12 shrink-0 select-none" aria-hidden>
          {slots.map((slot) => (
            <div key={slot.minutes} className="relative" style={{ height: slotHeight }}>
              <span
                className={cn(
                  'absolute -top-1.5 right-2 text-[10.5px] tabular-nums',
                  slot.isHour ? 'font-medium text-ink-soft' : 'text-ink-muted',
                )}
              >
                {slot.label}
              </span>
            </div>
          ))}
        </div>

        <div className="relative min-w-0 flex-1 border-l border-line">
          {slots.map((slot) => (
            <button
              key={slot.minutes}
              type="button"
              onClick={() => onCreateAt(slot.label)}
              aria-label={`Создать событие в ${slot.label}`}
              className="group absolute inset-x-0 flex items-start justify-end border-t border-line pr-1.5 transition-colors hover:bg-surface-hover"
              style={{ top: slot.minutes * MINUTE_HEIGHT, height: slotHeight }}
            >
              <Plus
                size={12}
                aria-hidden
                className="mt-1 text-accent opacity-0 transition-opacity group-hover:opacity-70"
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
              variant="day"
              onSelect={onSelectOccurrence}
            />
          ))}

          {isToday ? (
            <div
              className="pointer-events-none absolute inset-x-0 z-30"
              style={{ top: minutesFromMidnight(now) * MINUTE_HEIGHT }}
              aria-hidden
            >
              <div className="relative h-0.5 -translate-y-1/2 rounded-full bg-danger">
                <span className="absolute top-1/2 -left-1 size-2 -translate-y-1/2 rounded-full bg-danger" />
                <span className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm border border-danger bg-surface px-1 text-[9.5px] font-semibold text-danger tabular-nums">
                  {formatTime(now)}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
