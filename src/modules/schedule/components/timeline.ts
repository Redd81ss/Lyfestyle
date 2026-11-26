import { fromMinutes } from '@/services/schedule/datetime';

/** Шаг сетки таймлайна в минутах. */
export type TimelineStep = 30 | 60;

/** Пикселей на минуту: сутки всегда занимают 1440px независимо от шага. */
export const MINUTE_HEIGHT = 1;
export const DAY_MINUTES = 24 * 60;
export const DAY_HEIGHT = DAY_MINUTES * MINUTE_HEIGHT;

export interface TimelineSlot {
  /** Минуты от полуночи. */
  minutes: number;
  label: string;
  /** Ровный час — для более контрастной подписи. */
  isHour: boolean;
}

export function buildSlots(step: TimelineStep): TimelineSlot[] {
  const slots: TimelineSlot[] = [];

  for (let minutes = 0; minutes < DAY_MINUTES; minutes += step) {
    slots.push({ minutes, label: fromMinutes(minutes), isHour: minutes % 60 === 0 });
  }

  return slots;
}

export function minutesFromMidnight(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** Вертикальная геометрия блока события внутри сетки суток. */
export function occurrenceGeometry(start: Date, end: Date): { top: number; height: number } {
  const top = minutesFromMidnight(start) * MINUTE_HEIGHT;
  const duration = Math.max((end.getTime() - start.getTime()) / 60_000, 15);
  const height = Math.max(Math.min(duration * MINUTE_HEIGHT, DAY_HEIGHT - top) - 2, 18);

  return { top, height };
}
