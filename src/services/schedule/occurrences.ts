import { differenceInCalendarDays, eachDayOfInterval, startOfDay } from 'date-fns';

import { formatEventDateKey, combineDateAndTime, parseEventDate } from './datetime';
import type { ScheduleEvent, ScheduleOccurrence } from './types';

/** Страховка от случайного запроса на годы вперёд. */
const MAX_RANGE_DAYS = 400;

/** Проверяет, попадает ли событие (с учётом повторения) на конкретный день. */
export function matchesRepeatRule(event: ScheduleEvent, day: Date): boolean {
  const base = parseEventDate(event.date);

  if (!base) {
    return false;
  }

  const offset = differenceInCalendarDays(startOfDay(day), startOfDay(base));

  if (offset < 0) {
    return false;
  }

  switch (event.repeat) {
    case 'none':
      return offset === 0;
    case 'daily':
      return true;
    case 'weekdays': {
      const weekday = day.getDay();
      return weekday !== 0 && weekday !== 6;
    }
    case 'weekly':
      return offset % 7 === 0;
    case 'monthly':
      return day.getDate() === base.getDate();
  }
}

/** Строит вхождение события на выбранный день; null для некорректной даты. */
export function buildOccurrence(event: ScheduleEvent, day: Date): ScheduleOccurrence | null {
  if (!matchesRepeatRule(event, day)) {
    return null;
  }

  const start = combineDateAndTime(day, event.startTime);
  const end = combineDateAndTime(day, event.endTime);

  // Защита от повреждённых данных: нулевая или отрицательная длительность.
  if (end.getTime() <= start.getTime()) {
    end.setTime(start.getTime() + 15 * 60_000);
  }

  return {
    key: `${event.id}:${formatEventDateKey(day)}`,
    event,
    start,
    end,
  };
}

/** Все вхождения событий на день, отсортированные по времени начала. */
export function getOccurrencesForDay(events: ScheduleEvent[], day: Date): ScheduleOccurrence[] {
  const dayStart = startOfDay(day);

  return events
    .filter((event) => matchesRepeatRule(event, dayStart))
    .map((event) => buildOccurrence(event, dayStart))
    .filter((occurrence): occurrence is ScheduleOccurrence => occurrence !== null)
    .sort(
      (left, right) =>
        left.start.getTime() - right.start.getTime() ||
        left.event.title.localeCompare(right.event.title, 'ru'),
    );
}

/** Все вхождения событий в диапазоне дат (включительно). */
export function getOccurrencesForRange(
  events: ScheduleEvent[],
  rangeStart: Date,
  rangeEnd: Date,
): ScheduleOccurrence[] {
  const start = startOfDay(rangeStart);
  const end = startOfDay(rangeEnd);

  if (end.getTime() < start.getTime()) {
    return [];
  }

  const days = eachDayOfInterval({ start, end }).slice(0, MAX_RANGE_DAYS);
  return days.flatMap((day) => getOccurrencesForDay(events, day));
}

export interface PositionedOccurrence {
  occurrence: ScheduleOccurrence;
  /** Номер колонки внутри группы пересекающихся событий. */
  column: number;
  /** Сколько колонок занимает группа. */
  columns: number;
}

/**
 * Раскладывает пересекающиеся события по колонкам, чтобы они не перекрывали
 * друг друга на сетке дня и недели.
 */
export function layoutOccurrences(occurrences: ScheduleOccurrence[]): PositionedOccurrence[] {
  const sorted = [...occurrences].sort(
    (left, right) =>
      left.start.getTime() - right.start.getTime() || right.end.getTime() - left.end.getTime(),
  );

  const result: PositionedOccurrence[] = [];
  let cluster: ScheduleOccurrence[] = [];
  let clusterEnd = 0;

  const flushCluster = (): void => {
    if (cluster.length === 0) {
      return;
    }

    const columnEnds: number[] = [];
    const placements: PositionedOccurrence[] = [];

    cluster.forEach((occurrence) => {
      let column = columnEnds.findIndex((end) => end <= occurrence.start.getTime());

      if (column === -1) {
        column = columnEnds.length;
        columnEnds.push(occurrence.end.getTime());
      } else {
        columnEnds[column] = occurrence.end.getTime();
      }

      placements.push({ occurrence, column, columns: 1 });
    });

    const columns = Math.max(1, columnEnds.length);
    placements.forEach((placement) => result.push({ ...placement, columns }));

    cluster = [];
    clusterEnd = 0;
  };

  sorted.forEach((occurrence) => {
    if (cluster.length > 0 && occurrence.start.getTime() >= clusterEnd) {
      flushCluster();
    }

    cluster.push(occurrence);
    clusterEnd = Math.max(clusterEnd, occurrence.end.getTime());
  });

  flushCluster();
  return result;
}
