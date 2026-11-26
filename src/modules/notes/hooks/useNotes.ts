import { useCallback, useEffect, useRef, useState } from 'react';

import { useToast } from '@/hooks/useToast';
import {
  createNote as createNoteInStorage,
  deleteNote as deleteNoteInStorage,
  loadNotes,
  sortNotes,
  toNoteInput,
  updateNote as updateNoteInStorage,
} from '@/services/notes/notesService';
import type { Note, NoteInput } from '@/services/notes/types';
import { onStorageChanged, storageAdapter } from '@/services/storage';

/** Задержка автосохранения после последнего нажатия клавиши. */
const AUTOSAVE_DELAY_MS = 500;

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface NotesApi {
  notes: Note[];
  isLoading: boolean;
  /** Есть несохранённые изменения (таймер автосохранения или запись в процессе). */
  isSaving: boolean;
  createNote: (input: NoteInput) => Promise<Note | null>;
  /** Мгновенно обновляет состояние и откладывает запись в хранилище. */
  patchNote: (id: string, patch: Partial<NoteInput>) => void;
  /** Сохраняет изменения сразу — для структурных действий. */
  updateNote: (id: string, input: NoteInput) => Promise<Note | null>;
  removeNote: (id: string) => Promise<boolean>;
}

/** Заметки с автосохранением при вводе и тостами об ошибках. */
export function useNotes(): NotesApi {
  const { notify } = useToast();
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const notesRef = useRef<Note[]>([]);
  const pendingRef = useRef<Map<string, number>>(new Map());
  const activeWritesRef = useRef(0);

  const finishWrite = useCallback((): void => {
    activeWritesRef.current = Math.max(0, activeWritesRef.current - 1);

    if (pendingRef.current.size === 0 && activeWritesRef.current === 0) {
      setIsSaving(false);
    }
  }, []);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  const cancelPending = useCallback((id: string): void => {
    const timer = pendingRef.current.get(id);

    if (timer !== undefined) {
      window.clearTimeout(timer);
      pendingRef.current.delete(id);
    }

    if (pendingRef.current.size === 0 && activeWritesRef.current === 0) {
      setIsSaving(false);
    }
  }, []);

  const reload = useCallback(async () => {
    try {
      const nextNotes = await loadNotes(storageAdapter);
      notesRef.current = nextNotes;
      setNotes(nextNotes);
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось загрузить заметки',
        description: describeError(error, 'Попробуйте перезагрузить страницу.'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void reload();

    return onStorageChanged((detail) => {
      if (detail.reason !== 'write') {
        pendingRef.current.forEach((timer) => window.clearTimeout(timer));
        pendingRef.current.clear();
        setIsSaving(false);
        void reload();
      }
    });
  }, [reload]);

  const createNote = useCallback(
    async (input: NoteInput): Promise<Note | null> => {
      try {
        const created = await createNoteInStorage(storageAdapter, input);
        setNotes((current) => sortNotes([...current, created]));
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось создать заметку',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateNote = useCallback(
    async (id: string, input: NoteInput): Promise<Note | null> => {
      cancelPending(id);
      setIsSaving(true);
      activeWritesRef.current += 1;
      const revision = notesRef.current.find((note) => note.id === id)?.updatedAt;

      try {
        const saved = await updateNoteInStorage(storageAdapter, id, input);
        const current = notesRef.current.find((note) => note.id === id);

        // Если пользователь успел напечатать новое, не затираем свежий текст старым ответом.
        if (!current || current.updatedAt === revision) {
          notesRef.current = sortNotes(
            notesRef.current.map((note) => (note.id === id ? saved : note)),
          );
          setNotes(notesRef.current);
        }

        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить заметку',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return null;
      } finally {
        finishWrite();
      }
    },
    [cancelPending, finishWrite, notify],
  );

  const persistPending = useCallback(
    async (id: string): Promise<void> => {
      const note = notesRef.current.find((entry) => entry.id === id);

      if (!note) {
        if (pendingRef.current.size === 0 && activeWritesRef.current === 0) {
          setIsSaving(false);
        }

        return;
      }

      const revision = note.updatedAt;
      activeWritesRef.current += 1;

      try {
        const saved = await updateNoteInStorage(storageAdapter, id, toNoteInput(note));
        const current = notesRef.current.find((entry) => entry.id === id);

        // Пока шла запись, пользователь мог продолжить печатать.
        // В этом случае оставляем более свежий локальный текст.
        if (current && current.updatedAt === revision) {
          notesRef.current = sortNotes(
            notesRef.current.map((entry) => (entry.id === id ? saved : entry)),
          );
          setNotes(notesRef.current);
        }
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Автосохранение не удалось',
          description: describeError(error, 'Проверьте свободное место в хранилище.'),
        });
      } finally {
        finishWrite();
      }
    },
    [finishWrite, notify],
  );

  const schedulePersist = useCallback(
    (id: string): void => {
      cancelPending(id);
      setIsSaving(true);

      const timer = window.setTimeout(() => {
        pendingRef.current.delete(id);
        void persistPending(id);
      }, AUTOSAVE_DELAY_MS);

      pendingRef.current.set(id, timer);
    },
    [cancelPending, persistPending],
  );

  const patchNote = useCallback(
    (id: string, patch: Partial<NoteInput>): void => {
      const timestamp = new Date().toISOString();

      notesRef.current = sortNotes(
        notesRef.current.map((note) =>
          note.id === id ? { ...note, ...patch, updatedAt: timestamp } : note,
        ),
      );
      setNotes(notesRef.current);
      schedulePersist(id);
    },
    [schedulePersist],
  );

  const removeNote = useCallback(
    async (id: string): Promise<boolean> => {
      cancelPending(id);

      try {
        const removed = await deleteNoteInStorage(storageAdapter, id);

        if (removed) {
          notesRef.current = notesRef.current.filter((note) => note.id !== id);
          setNotes(notesRef.current);
        }

        return removed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить заметку',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [cancelPending, notify],
  );

  // При уходе со страницы дописываем отложенные изменения, чтобы не потерять ввод.
  useEffect(() => {
    return () => {
      pendingRef.current.forEach((timer, id) => {
        window.clearTimeout(timer);
        const note = notesRef.current.find((entry) => entry.id === id);

        if (note) {
          void updateNoteInStorage(storageAdapter, id, toNoteInput(note)).catch(
            () => undefined,
          );
        }
      });
      pendingRef.current.clear();
    };
  }, []);

  return {
    notes,
    isLoading,
    isSaving,
    createNote,
    patchNote,
    updateNote,
    removeNote,
  };
}

