import type { ReminderMinutes, RepeatRule, ScheduleCategoryId } from './types';

export interface ScheduleCategoryPreset {
  id: ScheduleCategoryId;
  label: string;
  /** Цвет метки категории. Тема интерфейса красится CSS-переменными, это только кодирование событий. */
  color: string;
}

const OTHER_CATEGORY: ScheduleCategoryPreset = { id: 'other', label: 'Другое', color: '#64748b' };

export const SCHEDULE_CATEGORIES: readonly ScheduleCategoryPreset[] = [
  { id: 'work', label: 'Работа', color: '#3b82f6' },
  { id: 'personal', label: 'Личное', color: '#10b981' },
  { id: 'health', label: 'Здоровье', color: '#f97316' },
  { id: 'study', label: 'Учёба', color: '#8b5cf6' },
  { id: 'rest', label: 'Отдых', color: '#ec4899' },
  OTHER_CATEGORY,
];

export function getScheduleCategory(id: string): ScheduleCategoryPreset {
  return SCHEDULE_CATEGORIES.find((category) => category.id === id) ?? OTHER_CATEGORY;
}

export interface RepeatOption {
  value: RepeatRule;
  label: string;
  /** Короткая подпись для бейджа в списке событий. */
  shortLabel: string;
}

export const REPEAT_OPTIONS: readonly RepeatOption[] = [
  { value: 'none', label: 'Не повторять', shortLabel: 'Один раз' },
  { value: 'daily', label: 'Ежедневно', shortLabel: 'Каждый день' },
  { value: 'weekdays', label: 'По будням (пн–пт)', shortLabel: 'По будням' },
  { value: 'weekly', label: 'Еженедельно', shortLabel: 'Каждую неделю' },
  { value: 'monthly', label: 'Ежемесячно', shortLabel: 'Каждый месяц' },
];

export function getRepeatOption(rule: RepeatRule): RepeatOption {
  return REPEAT_OPTIONS.find((option) => option.value === rule) ?? REPEAT_OPTIONS[0];
}

export interface ReminderOption {
  value: ReminderMinutes | null;
  label: string;
}

export const REMINDER_OPTIONS: readonly ReminderOption[] = [
  { value: null, label: 'Без напоминания' },
  { value: 0, label: 'В момент начала' },
  { value: 5, label: 'За 5 минут' },
  { value: 15, label: 'За 15 минут' },
  { value: 30, label: 'За 30 минут' },
];

export const REMINDER_MINUTES: readonly ReminderMinutes[] = [0, 5, 15, 30];

export function getReminderLabel(minutes: ReminderMinutes | null): string {
  if (minutes === null) {
    return 'Без напоминания';
  }

  return minutes === 0 ? 'В момент начала' : `За ${minutes} мин.`;
}

/** Текст для уведомления: «Событие начнётся через 15 мин.» */
export function getReminderLeadText(minutes: ReminderMinutes): string {
  return minutes === 0 ? 'Событие начинается сейчас' : `Событие начнётся через ${minutes} мин.`;
}
