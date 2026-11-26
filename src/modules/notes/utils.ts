import { format, isThisYear, isToday, isYesterday } from 'date-fns';
import { ru } from 'date-fns/locale';

import { NOTE_EMPTY_PREVIEW, NOTE_UNTITLED_LABEL } from '@/services/notes/catalog';
import { stripMarkdown } from '@/services/notes/markdown';
import type { Note, NoteInput } from '@/services/notes/types';

/** Черновик новой заметки. */
export function createNoteDraft(): NoteInput {
  return {
    title: '',
    content: '',
    tags: [],
    color: 'default',
    isPinned: false,
  };
}

export function getNoteDisplayTitle(note: Note): string {
  return note.title.trim() || stripMarkdown(note.content, 48) || NOTE_UNTITLED_LABEL;
}

/** Короткое описание для левой колонки. */
export function getNotePreview(note: Note): string {
  return stripMarkdown(note.content) || NOTE_EMPTY_PREVIEW;
}

/** Пример: «Сегодня, 14:05», «Вчера, 09:20», «26 ноя, 18:00». */
export function formatNoteUpdatedAt(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  if (isToday(date)) {
    return `Сегодня, ${format(date, 'HH:mm', { locale: ru })}`;
  }

  if (isYesterday(date)) {
    return `Вчера, ${format(date, 'HH:mm', { locale: ru })}`;
  }

  if (isThisYear(date)) {
    return format(date, 'd MMM, HH:mm', { locale: ru });
  }

  return format(date, 'd MMM yyyy', { locale: ru });
}

/** Число слов и символов — для нижней панели редактора. */
export function countNoteContent(content: string): { words: number; characters: number } {
  const trimmed = content.trim();

  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    characters: content.length,
  };
}
