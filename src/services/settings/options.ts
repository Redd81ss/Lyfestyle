import { Monitor, Moon, Sun } from 'lucide-react';

import type {
  AccentColor,
  AccentPreset,
  Density,
  RadiusStyle,
  SelectOption,
  ThemeMode,
} from '@/types';

/**
 * Пресеты акцента. HEX используется только для кружка-превью в настройках,
 * сам интерфейс окрашивается исключительно через CSS-переменные.
 */
export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'blue', label: 'Синий', swatch: '#2563eb' },
  { id: 'emerald', label: 'Изумрудный', swatch: '#059669' },
  { id: 'violet', label: 'Фиолетовый', swatch: '#7c3aed' },
  { id: 'orange', label: 'Оранжевый', swatch: '#ea580c' },
  { id: 'rose', label: 'Розовый', swatch: '#e11d48' },
];

export const THEME_OPTIONS: SelectOption<ThemeMode>[] = [
  { value: 'light', label: 'Светлая', icon: Sun },
  { value: 'dark', label: 'Тёмная', icon: Moon },
  { value: 'system', label: 'Системная', icon: Monitor },
];

export const DENSITY_OPTIONS: SelectOption<Density>[] = [
  { value: 'standard', label: 'Стандартный' },
  { value: 'compact', label: 'Компактный' },
];

export const RADIUS_OPTIONS: SelectOption<RadiusStyle>[] = [
  { value: 'sharp', label: 'Острые' },
  { value: 'medium', label: 'Средние' },
  { value: 'soft', label: 'Мягкие' },
];

export function getAccentPreset(id: AccentColor): AccentPreset {
  return ACCENT_PRESETS.find((preset) => preset.id === id) ?? ACCENT_PRESETS[0];
}
