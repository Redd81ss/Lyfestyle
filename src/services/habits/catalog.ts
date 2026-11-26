import {
  Apple,
  Bike,
  BookOpen,
  Brain,
  Droplets,
  Dumbbell,
  Footprints,
  HeartPulse,
  Languages,
  Moon,
  NotebookPen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { pluralize } from '@/lib/format';

import type {
  HabitColorId,
  HabitGoal,
  HabitGoalType,
  HabitIconId,
  HabitStreakUnit,
} from './types';

export interface HabitIconPreset {
  id: HabitIconId;
  label: string;
  icon: LucideIcon;
}

export const HABIT_ICONS: readonly HabitIconPreset[] = [
  { id: 'water', label: 'Вода', icon: Droplets },
  { id: 'sport', label: 'Спорт', icon: Dumbbell },
  { id: 'reading', label: 'Чтение', icon: BookOpen },
  { id: 'meditation', label: 'Медитация', icon: Brain },
  { id: 'sleep', label: 'Сон', icon: Moon },
  { id: 'walk', label: 'Прогулка', icon: Footprints },
  { id: 'nutrition', label: 'Питание', icon: Apple },
  { id: 'bike', label: 'Велосипед', icon: Bike },
  { id: 'journal', label: 'Дневник', icon: NotebookPen },
  { id: 'language', label: 'Языки', icon: Languages },
  { id: 'health', label: 'Здоровье', icon: HeartPulse },
];

const DEFAULT_ICON = HABIT_ICONS[0];

export function getHabitIcon(id: string): HabitIconPreset {
  return HABIT_ICONS.find((preset) => preset.id === id) ?? DEFAULT_ICON;
}

export interface HabitColorPreset {
  id: HabitColorId;
  label: string;
  /** Цвет привычки кодирует данные в матрице и heatmap, а не акцент темы. */
  value: string;
}

export const HABIT_COLORS: readonly HabitColorPreset[] = [
  { id: 'blue', label: 'Синий', value: '#3b82f6' },
  { id: 'emerald', label: 'Изумрудный', value: '#10b981' },
  { id: 'violet', label: 'Фиолетовый', value: '#8b5cf6' },
  { id: 'orange', label: 'Оранжевый', value: '#f97316' },
  { id: 'rose', label: 'Розовый', value: '#f43f5e' },
  { id: 'amber', label: 'Янтарный', value: '#f59e0b' },
  { id: 'cyan', label: 'Бирюзовый', value: '#06b6d4' },
  { id: 'slate', label: 'Графитовый', value: '#64748b' },
];

const DEFAULT_COLOR = HABIT_COLORS[0];

export function getHabitColor(id: string): HabitColorPreset {
  return HABIT_COLORS.find((preset) => preset.id === id) ?? DEFAULT_COLOR;
}

export interface HabitGoalPreset {
  id: HabitGoalType;
  label: string;
  hint: string;
}

export const HABIT_GOAL_PRESETS: readonly HabitGoalPreset[] = [
  {
    id: 'daily',
    label: 'Каждый день',
    hint: 'Серия считается в днях: пропущенный день прерывает её.',
  },
  {
    id: 'weekly',
    label: 'N раз в неделю',
    hint: 'Серия считается в неделях: неделя засчитывается при достижении цели.',
  },
];

const DEFAULT_GOAL = HABIT_GOAL_PRESETS[0];

export function getHabitGoalPreset(id: HabitGoalType): HabitGoalPreset {
  return HABIT_GOAL_PRESETS.find((preset) => preset.id === id) ?? DEFAULT_GOAL;
}

export const DEFAULT_HABIT_REMINDER_TIME = '09:00';

/** Максимальная цель «N раз в неделю». */
export const HABIT_MAX_TIMES_PER_WEEK = 7;

/** Подписи дней недели с понедельника. */
export const HABIT_WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

/** Пример: «Каждый день» или «3 раза в неделю». */
export function getHabitGoalLabel(goal: HabitGoal): string {
  if (goal.type === 'daily') {
    return 'Каждый день';
  }

  return `${goal.timesPerWeek} ${pluralize(goal.timesPerWeek, 'раз', 'раза', 'раз')} в неделю`;
}

/** Пояснение к цели для формы и карточек статистики. */
export function getHabitGoalHint(goal: HabitGoal): string {
  if (goal.type === 'daily') {
    return 'Отмечайте выполнение ежедневно — серия не должна прерываться.';
  }

  return `Нужно ${goal.timesPerWeek} ${pluralize(goal.timesPerWeek, 'выполнение', 'выполнения', 'выполнений')} в неделю — дни выбираете сами.`;
}

/** Человекочитаемая серия: «12 дней», «3 недели» или «нет серии». */
export function formatHabitStreak(value: number, unit: HabitStreakUnit): string {
  if (value <= 0) {
    return 'Нет серии';
  }

  return unit === 'days'
    ? `${value} ${pluralize(value, 'день', 'дня', 'дней')}`
    : `${value} ${pluralize(value, 'неделя', 'недели', 'недель')}`;
}

/** Подпись времени напоминания: «Ежедневно в 09:00». */
export function formatHabitReminderLabel(time: string): string {
  return `Ежедневно в ${time}`;
}
