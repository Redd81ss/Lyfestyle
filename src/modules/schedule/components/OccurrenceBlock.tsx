import { cn } from '@/lib/cn';
import { getScheduleCategory } from '@/services/schedule/catalog';
import { formatTimeRange } from '@/services/schedule/datetime';
import type { ScheduleOccurrence } from '@/services/schedule/types';
import { occurrenceGeometry } from './timeline';

interface OccurrenceBlockProps {
  occurrence: ScheduleOccurrence;
  column: number;
  columns: number;
  now: Date;
  /** В неделе колонки узкие — текст компактнее. */
  variant: 'day' | 'week';
  onSelect: (occurrence: ScheduleOccurrence) => void;
}

/** Блок события на сетке: цвет категории, время и подсветка идущего сейчас события. */
export function OccurrenceBlock({
  occurrence,
  column,
  columns,
  now,
  variant,
  onSelect,
}: OccurrenceBlockProps) {
  const category = getScheduleCategory(occurrence.event.category);
  const { top, height } = occurrenceGeometry(occurrence.start, occurrence.end);
  const width = 100 / columns;
  const timeRange = formatTimeRange(occurrence.start, occurrence.end);
  const isLive =
    now.getTime() >= occurrence.start.getTime() && now.getTime() < occurrence.end.getTime();
  const isWeek = variant === 'week';

  return (
    <button
      type="button"
      onClick={() => onSelect(occurrence)}
      aria-label={`${occurrence.event.title}, ${timeRange}`}
      className={cn(
        'absolute z-10 overflow-hidden rounded-md border border-l-[3px] text-left transition-shadow hover:z-20 hover:shadow-[var(--shadow-popover)]',
        isWeek ? 'px-1 py-0.5' : 'px-2 py-1',
        isLive && 'ring-2 ring-[var(--accent-ring)]',
      )}
      style={{
        top,
        height,
        left: `calc(${column * width}% + 2px)`,
        width: `calc(${width}% - 4px)`,
        borderColor: `${category.color}66`,
        borderLeftColor: category.color,
        backgroundColor: `${category.color}1f`,
      }}
      title={`${occurrence.event.title} · ${timeRange}`}
    >
      {isWeek ? (
        <>
          <span className="block truncate text-[10.5px] leading-tight font-medium text-ink">
            {occurrence.event.title}
          </span>
          {height >= 28 ? (
            <span className="block truncate text-[9.5px] leading-tight text-ink-soft tabular-nums">
              {timeRange}
            </span>
          ) : null}
        </>
      ) : (
        <>
          <span className="flex items-center gap-1.5">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: category.color }}
              aria-hidden
            />
            <span className="min-w-0 truncate text-[12px] leading-tight font-medium text-ink">
              {occurrence.event.title}
            </span>
          </span>

          {height >= 34 ? (
            <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-ink-soft tabular-nums">
              {timeRange}
              {occurrence.event.repeat !== 'none' ? ' · повтор' : ''}
            </span>
          ) : null}
        </>
      )}
    </button>
  );
}
