import type { NoteColorId } from './types';

export interface NoteColorPreset {
  id: NoteColorId;
  label: string;
  /** null — нейтральный фон без цветового кодирования. */
  value: string | null;
}

export const NOTE_COLORS: readonly NoteColorPreset[] = [
  { id: 'default', label: 'Без цвета', value: null },
  { id: 'amber', label: 'Янтарный', value: '#f59e0b' },
  { id: 'rose', label: 'Розовый', value: '#f43f5e' },
  { id: 'violet', label: 'Фиолетовый', value: '#8b5cf6' },
  { id: 'emerald', label: 'Изумрудный', value: '#10b981' },
  { id: 'sky', label: 'Голубой', value: '#0ea5e9' },
  { id: 'slate', label: 'Графитовый', value: '#64748b' },
];

const DEFAULT_NOTE_COLOR = NOTE_COLORS[0];

export function getNoteColor(id: string): NoteColorPreset {
  return NOTE_COLORS.find((preset) => preset.id === id) ?? DEFAULT_NOTE_COLOR;
}

/** Подпись заметки без заголовка. */
export const NOTE_UNTITLED_LABEL = 'Без названия';

/** Плейсхолдер пустой заметки в списке. */
export const NOTE_EMPTY_PREVIEW = 'Пустая заметка';

export const NOTE_MAX_TAGS = 12;
export const NOTE_TAG_MAX_LENGTH = 24;
