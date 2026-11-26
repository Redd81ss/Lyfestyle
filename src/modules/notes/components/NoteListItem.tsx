import { Pin } from 'lucide-react';

import { cn } from '@/lib/cn';
import { getNoteColor } from '@/services/notes/catalog';
import type { Note } from '@/services/notes/types';

import { formatNoteUpdatedAt, getNoteDisplayTitle, getNotePreview } from '../utils';

interface NoteListItemProps {
  note: Note;
  isActive: boolean;
  onSelect: (id: string) => void;
}

/** Строка списка заметок: заголовок, превью, теги, закрепление и цвет. */
export function NoteListItem({ note, isActive, onSelect }: NoteListItemProps) {
  const color = getNoteColor(note.color).value;
  const ariaLabel = `${getNoteDisplayTitle(note)}${note.isPinned ? ', закреплена' : ''}`;

  return (
    <button
      type="button"
      onClick={() => onSelect(note.id)}
      aria-label={ariaLabel}
      aria-current={isActive ? 'true' : undefined}
      className={cn(
        'w-full rounded-md border px-3 py-2 text-left transition-colors',
        isActive
          ? 'border-accent bg-accent-soft'
          : 'border-transparent hover:border-line hover:bg-surface-hover',
      )}
      style={
        !isActive && color
          ? { backgroundColor: `${color}14`, boxShadow: `inset 3px 0 0 ${color}` }
          : isActive
            ? { boxShadow: 'inset 3px 0 0 var(--accent-primary)' }
            : undefined
      }
    >
      <div className="flex items-start gap-2">
        <p
          className={cn(
            'min-w-0 flex-1 text-[13px] leading-snug font-medium',
            isActive ? 'text-accent' : 'text-ink',
          )}
        >
          {getNoteDisplayTitle(note)}
        </p>

        {note.isPinned ? (
          <Pin
            size={13}
            className={cn('mt-0.5 shrink-0', isActive ? 'text-accent' : 'text-warning')}
            fill="currentColor"
            aria-hidden
          />
        ) : null}
      </div>

      <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-ink-muted">
        {getNotePreview(note)}
      </p>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        {note.tags.slice(0, 2).map((tag) => (
          <span
            key={tag}
            className="inline-flex max-w-24 items-center rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] text-ink-soft"
          >
            <span className="truncate">#{tag}</span>
          </span>
        ))}

        {note.tags.length > 2 ? (
          <span className="text-[10.5px] text-ink-muted">+{note.tags.length - 2}</span>
        ) : null}

        <span className="ml-auto text-[10.5px] whitespace-nowrap text-ink-muted">
          {formatNoteUpdatedAt(note.updatedAt)}
        </span>
      </div>
    </button>
  );
}
