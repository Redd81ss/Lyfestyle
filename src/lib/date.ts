import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

/** Пример: «26 ноября, среда». */
export function formatTodayLong(date: Date = new Date()): string {
  return format(date, 'd MMMM, EEEE', { locale: ru });
}

/** Пример: «26 ноября 2026». */
export function formatDateLong(date: Date): string {
  return format(date, 'd MMMM yyyy', { locale: ru });
}

/** Пример: «26.11.2026, 14:05». */
export function formatDateTimeRu(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return format(date, 'dd.MM.yyyy, HH:mm', { locale: ru });
}

/** Штамп для имени файла: «2026-11-26». */
export function formatFileStamp(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

/** Приветствие по времени суток. */
export function getGreeting(date: Date = new Date()): string {
  const hours = date.getHours();
  if (hours < 5) {
    return 'Доброй ночи';
  }
  if (hours < 12) {
    return 'Доброе утро';
  }
  if (hours < 18) {
    return 'Добрый день';
  }
  return 'Добрый вечер';
}
