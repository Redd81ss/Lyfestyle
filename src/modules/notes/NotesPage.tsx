import { useEffect, useMemo, useState } from 'react';
import { NotebookPen, Plus, Trash2 } from 'lucide-react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';
import { collectNoteTags, filterNotes } from '@/services/notes/notesService';
import type { Note } from '@/services/notes/types';

import { NoteEditor } from './components/NoteEditor';
import { NoteList } from './components/NoteList';
import { useNotes } from './hooks/useNotes';
import { createNoteDraft, getNoteDisplayTitle } from './utils';

type MobilePane = 'list' | 'editor';

export function NotesPage() {
  const notesApi = useNotes();
  const { notify } = useToast();

  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<MobilePane>('list');
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const tags = useMemo(() => collectNoteTags(notesApi.notes), [notesApi.notes]);
  const filteredNotes = useMemo(
    () => filterNotes(notesApi.notes, query, activeTag),
    [notesApi.notes, query, activeTag],
  );
  const selectedNote = notesApi.notes.find((note) => note.id === selectedId) ?? null;
  const countLabel = `${notesApi.notes.length} ${pluralize(
    notesApi.notes.length,
    'заметка',
    'заметки',
    'заметок',
  )}`;

  // Держим выбор валидным: после загрузки, удаления или первого создания заметки.
  useEffect(() => {
    if (notesApi.isLoading) {
      return;
    }

    if (selectedId && notesApi.notes.some((note) => note.id === selectedId)) {
      return;
    }

    const first = filteredNotes[0];
    setSelectedId(first?.id ?? null);
  }, [notesApi.isLoading, notesApi.notes, selectedId, filteredNotes]);

  // Если тег исчез после редактирования — снимаем фильтр.
  useEffect(() => {
    if (!activeTag) {
      return;
    }

    const exists = tags.some((tag) => tag.tag.toLowerCase() === activeTag.toLowerCase());

    if (!exists) {
      setActiveTag(null);
    }
  }, [tags, activeTag]);

  const handleCreate = async (): Promise<void> => {
    const created = await notesApi.createNote(createNoteDraft());

    if (!created) {
      return;
    }

    setQuery('');
    setActiveTag(null);
    setSelectedId(created.id);
    setMobilePane('editor');
  };

  const handleSelect = (id: string): void => {
    setSelectedId(id);
    setMobilePane('editor');
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    const removed = await notesApi.removeNote(pendingDelete.id);
    setIsDeleting(false);

    if (!removed) {
      return;
    }

    notify({
      variant: 'success',
      title: 'Заметка удалена',
      description: getNoteDisplayTitle(pendingDelete),
    });

    if (selectedId === pendingDelete.id) {
      setSelectedId(null);
      setMobilePane('list');
    }

    setPendingDelete(null);
  };


  return (
    <>
      <PageHeader
        title="Заметки"
        description="Markdown-редактор с автосохранением, тегами, поиском, цветными метками и закреплением важного."
        badge={<StatusBadge tone="accent">{countLabel}</StatusBadge>}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => void handleCreate()}>
            Новая заметка
          </Button>
        }
      />

      <div className="mt-4 grid gap-3 lg:h-[calc(100vh-11rem)] lg:min-h-[540px] lg:grid-cols-[310px_minmax(0,1fr)]">
        <Card
          className={cn(
            'flex min-h-[65vh] flex-col overflow-hidden lg:min-h-0',
            mobilePane === 'editor' && 'hidden lg:flex',
          )}
        >
          <NoteList
            notes={filteredNotes}
            tags={tags}
            activeTag={activeTag}
            query={query}
            selectedId={selectedId}
            isLoading={notesApi.isLoading}
            hasAnyNotes={notesApi.notes.length > 0}
            onSelect={handleSelect}
            onCreate={() => void handleCreate()}
            onQueryChange={setQuery}
            onTagChange={setActiveTag}
          />
        </Card>

        <Card
          className={cn(
            'flex min-h-[70vh] flex-col overflow-hidden lg:min-h-0',
            mobilePane === 'list' && 'hidden lg:flex',
          )}
        >
          {notesApi.isLoading ? (
            <p className="py-10 text-center text-[13px] text-ink-muted">Загружаем заметки…</p>
          ) : selectedNote ? (
            <NoteEditor
              key={selectedNote.id}
              note={selectedNote}
              isSaving={notesApi.isSaving}
              onPatch={(patch) => notesApi.patchNote(selectedNote.id, patch)}
              onDelete={() => setPendingDelete(selectedNote)}
              onBack={() => setMobilePane('list')}
            />
          ) : (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                icon={NotebookPen}
                title={notesApi.notes.length > 0 ? 'Выберите заметку' : 'Заметок пока нет'}
                description={
                  notesApi.notes.length > 0
                    ? 'Слева можно найти запись по тексту или тегу.'
                    : 'Создайте первую заметку — заголовок, Markdown-текст и теги сохранятся автоматически.'
                }
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Plus}
                    onClick={() => void handleCreate()}
                  >
                    Новая заметка
                  </Button>
                }
              />
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Удалить заметку?"
        description="Действие нельзя отменить."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
            >
              {isDeleting ? 'Удаляем…' : 'Удалить'}
            </Button>
          </>
        }
      >
        {pendingDelete ? (
          <div className="space-y-2 text-[12.5px] leading-snug text-ink-soft">
            <p className="text-[13px] font-medium text-ink">
              {getNoteDisplayTitle(pendingDelete)}
            </p>
            <p className="text-warning">
              Текст, теги и цвет будут удалены из локального хранилища.
            </p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

