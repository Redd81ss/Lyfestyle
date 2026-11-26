/** Пресет цвета заметки. */
export type NoteColorId = 'default' | 'amber' | 'rose' | 'violet' | 'emerald' | 'sky' | 'slate';

/** Заметка в Markdown с тегами, цветом и закреплением. */
export interface Note {
  id: string;
  title: string;
  /** Текст в Markdown; пустая строка — пустая заметка. */
  content: string;
  tags: string[];
  color: NoteColorId;
  /** Закреплённые заметки всегда идут первыми в списке. */
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Поля, которые редактируются в заметке. */
export type NoteInput = Pick<Note, 'title' | 'content' | 'tags' | 'color' | 'isPinned'>;

export interface NoteTagSummary {
  tag: string;
  count: number;
}
