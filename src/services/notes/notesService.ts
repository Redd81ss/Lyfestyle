import { isRecord } from '@/lib/guards';
import { createEntityId, nowIso, Repository, storageAdapter } from '@/services/storage';
import type { StorageAdapter } from '@/services/storage';
import { STORAGE_KEYS } from '@/services/storage/keys';

import { NOTE_COLORS, NOTE_MAX_TAGS, NOTE_TAG_MAX_LENGTH } from './catalog';
import type { Note, NoteColorId, NoteInput, NoteTagSummary } from './types';

function createNoteRepository(adapter: StorageAdapter): Repository<Note> {
  return new Repository<Note>(adapter, STORAGE_KEYS.notes);
}

function pickColor(value: unknown): NoteColorId {
  if (typeof value === 'string') {
    const found = NOTE_COLORS.find((preset) => preset.id === value);

    if (found) {
      return found.id;
    }
  }

  return NOTE_COLORS[0].id;
}

/** Теги: обрезаем решётку, ограничиваем длину и убираем дубли без учёта регистра. */
export function normalizeNoteTags(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const tags: string[] = [];
  const seen = new Set<string>();

  input.forEach((value) => {
    if (typeof value !== 'string') {
      return;
    }

    const tag = value
      .trim()
      .replace(/^#+/, '')
      .replace(/\s+/g, ' ')
      .slice(0, NOTE_TAG_MAX_LENGTH)
      .trim();

    if (!tag) {
      return;
    }

    const key = tag.toLowerCase();

    if (seen.has(key) || tags.length >= NOTE_MAX_TAGS) {
      return;
    }

    seen.add(key);
    tags.push(tag);
  });

  return tags;
}

/** Приводит произвольные данные из хранилища к валидной заметке. */
export function normalizeNote(input: unknown): Note | null {
  if (!isRecord(input)) {
    return null;
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const content = typeof input.content === 'string' ? input.content : '';
  const tags = normalizeNoteTags(input.tags);
  const hasId = typeof input.id === 'string' && input.id !== '';

  // Пустой объект без идентификатора — мусор в хранилище, а не заметка.
  if (!hasId && !title && !content && tags.length === 0) {
    return null;
  }

  const createdAt = typeof input.createdAt === 'string' ? input.createdAt : nowIso();

  return {
    id: hasId ? (input.id as string) : createEntityId(),
    title,
    content,
    tags,
    color: pickColor(input.color),
    isPinned: input.isPinned === true,
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : createdAt,
  };
}

export function normalizeNotes(input: unknown): Note[] {
  if (!Array.isArray(input)) {
    return [];
  }

  const notes: Note[] = [];
  const seen = new Set<string>();

  input.forEach((item) => {
    const note = normalizeNote(item);

    if (note && !seen.has(note.id)) {
      seen.add(note.id);
      notes.push(note);
    }
  });

  return notes;
}

/** Закреплённые сверху, затем недавно изменённые. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort(
    (left, right) =>
      Number(right.isPinned) - Number(left.isPinned) ||
      right.updatedAt.localeCompare(left.updatedAt) ||
      right.createdAt.localeCompare(left.createdAt),
  );
}

export function toNoteInput(note: Note): NoteInput {
  return {
    title: note.title,
    content: note.content,
    tags: note.tags,
    color: note.color,
    isPinned: note.isPinned,
  };
}

export async function loadNotes(adapter: StorageAdapter = storageAdapter): Promise<Note[]> {
  const raw = await adapter.read<unknown>(STORAGE_KEYS.notes);
  return sortNotes(normalizeNotes(raw));
}

export async function createNote(adapter: StorageAdapter, input: NoteInput): Promise<Note> {
  const timestamp = nowIso();
  const note = normalizeNote({
    ...input,
    id: createEntityId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (!note) {
    throw new Error('Не удалось создать заметку.');
  }

  await createNoteRepository(adapter).create(note);
  return note;
}

export async function updateNote(
  adapter: StorageAdapter,
  id: string,
  input: NoteInput,
): Promise<Note> {
  const repository = createNoteRepository(adapter);
  const current = await repository.getById(id);

  if (!current) {
    throw new Error('Заметка не найдена — возможно, она уже удалена.');
  }

  const updated = normalizeNote({
    ...input,
    id,
    createdAt: current.createdAt,
    updatedAt: nowIso(),
  });

  if (!updated) {
    throw new Error('Не удалось сохранить заметку.');
  }

  const saved = await repository.update(id, updated);

  if (!saved) {
    throw new Error('Не удалось сохранить заметку — попробуйте ещё раз.');
  }

  return saved;
}

export async function deleteNote(adapter: StorageAdapter, id: string): Promise<boolean> {
  return createNoteRepository(adapter).remove(id);
}

/** Поиск по заголовку, тексту и тегам + фильтр по одному тегу. */
export function filterNotes(notes: Note[], query: string, tag: string | null): Note[] {
  const normalizedQuery = query.trim().toLowerCase();

  return notes.filter((note) => {
    if (tag && !note.tags.some((entry) => entry.toLowerCase() === tag.toLowerCase())) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = `${note.title}\n${note.content}\n${note.tags.join(' ')}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

/** Уникальные теги с количеством заметок — для фильтров в списке. */
export function collectNoteTags(notes: Note[]): NoteTagSummary[] {
  const map = new Map<string, NoteTagSummary>();

  notes.forEach((note) => {
    note.tags.forEach((tag) => {
      const key = tag.toLowerCase();
      const current = map.get(key);

      if (current) {
        current.count += 1;
        return;
      }

      map.set(key, { tag, count: 1 });
    });
  });

  return [...map.values()].sort(
    (left, right) => right.count - left.count || left.tag.localeCompare(right.tag, 'ru'),
  );
}

