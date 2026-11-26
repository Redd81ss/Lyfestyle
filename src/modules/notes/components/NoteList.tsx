import { NotebookPen, Plus, Search, Tag, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';
import type { Note, NoteTagSummary } from '@/services/notes/types';

import { NoteListItem } from './NoteListItem';

interface NoteListProps {
  notes: Note[];
  tags: NoteTagSummary[];
  activeTag: string | null;
  query: string;
  selectedId: string | null;
  isLoading: boolean;
  hasAnyNotes: boolean;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onQueryChange: (value: string) => void;
  onTagChange: (tag: string | null) => void;
}

function NoteGroup({
  label,
  notes,
  selectedId,
  onSelect,
}: {
  label: string;
  notes: Note[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (notes.length === 0) {
    return null;
  }

  return (
    <section>
      <p className="mb-1.5 px-0.5 text-[10.5px] font-semibold tracking-wide text-ink-muted uppercase">
        {label}
      </p>
      <div className="space-y-1.5">
        {notes.map((note) => (
          <NoteListItem
            key={note.id}
            note={note}
            isActive={note.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  );
}

/** Левая колонка: поиск, теги и список заметок с закреплёнными сверху. */
export function NoteList({
  notes,
  tags,
  activeTag,
  query,
  selectedId,
  isLoading,
  hasAnyNotes,
  onSelect,
  onCreate,
  onQueryChange,
  onTagChange,
}: NoteListProps) {
  const pinned = notes.filter((note) => note.isPinned);
  const others = notes.filter((note) => !note.isPinned);
  const countLabel = `${notes.length} ${pluralize(notes.length, 'заметка', 'заметки', 'заметок')}`;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="app-section-head flex items-center justify-between gap-2 border-b border-line">
        <div className="min-w-0">
          <h2 className="text-[14px] font-semibold text-ink">Все заметки</h2>
          <p className="mt-0.5 text-[11.5px] text-ink-muted">{countLabel}</p>
        </div>

        <Button size="sm" variant="primary" icon={Plus} onClick={onCreate}>
          Новая
        </Button>
      </div>

      <div className="space-y-2 border-b border-line px-2.5 py-2.5">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <input
            type="text"
            value={query}
            placeholder="Поиск по заметкам"
            aria-label="Поиск по заметкам"
            className="app-control-h w-full rounded-md border border-line bg-surface pr-8 pl-8 text-[12.5px] text-ink transition-colors placeholder:text-ink-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)]"
            onChange={(event) => onQueryChange(event.target.value)}
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Очистить поиск"
              className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 place-items-center rounded-sm text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <X size={13} aria-hidden />
            </button>
          ) : null}
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => onTagChange(null)}
            aria-pressed={activeTag === null}
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors',
              activeTag === null
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-line text-ink-soft hover:bg-surface-hover',
            )}
          >
            <Tag size={11} aria-hidden />
            Все теги
          </button>

          {tags.map((tag) => {
            const isActive = activeTag?.toLowerCase() === tag.tag.toLowerCase();

            return (
              <button
                key={tag.tag}
                type="button"
                onClick={() => onTagChange(isActive ? null : tag.tag)}
                aria-pressed={isActive}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors',
                  isActive
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line text-ink-soft hover:bg-surface-hover',
                )}
              >
                #{tag.tag}
                <span className="text-[10px] opacity-70">{tag.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
        {isLoading ? (
          <p className="py-8 text-center text-[12.5px] text-ink-muted">Загружаем заметки…</p>
        ) : !hasAnyNotes ? (
          <EmptyState
            icon={NotebookPen}
            title="Заметок пока нет"
            description="Создайте первую заметку — текст сохраняется автоматически."
            action={
              <Button size="sm" variant="primary" icon={Plus} onClick={onCreate}>
                Новая заметка
              </Button>
            }
          />
        ) : notes.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Ничего не найдено"
            description="Измените запрос или сбросьте фильтр по тегу."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onQueryChange('');
                  onTagChange(null);
                }}
              >
                Сбросить фильтры
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            <NoteGroup
              label="Закреплённые"
              notes={pinned}
              selectedId={selectedId}
              onSelect={onSelect}
            />
            <NoteGroup
              label={pinned.length > 0 ? 'Остальные' : 'Заметки'}
              notes={others}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          </div>
        )}
      </div>
    </div>
  );
}

