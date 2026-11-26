import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  X,
} from 'lucide-react';

import { cn } from '@/lib/cn';
import {
  NOTE_COLORS,
  NOTE_MAX_TAGS,
  NOTE_TAG_MAX_LENGTH,
  getNoteColor,
} from '@/services/notes/catalog';
import { renderMarkdown } from '@/services/notes/markdown';
import type { Note, NoteColorId, NoteInput } from '@/services/notes/types';

import { applyMarkdownCommand, type MarkdownCommand } from '../formatting';
import { countNoteContent, formatNoteUpdatedAt } from '../utils';
import { NoteToolbar } from './NoteToolbar';

type EditorPane = 'write' | 'preview';

interface NoteEditorProps {
  note: Note;
  isSaving: boolean;
  onPatch: (patch: Partial<NoteInput>) => void;
  onDelete: () => void;
  onBack: () => void;
}

interface NoteColorPickerProps {
  value: NoteColorId;
  onChange: (color: NoteColorId) => void;
}

function NoteColorPicker({ value, onChange }: NoteColorPickerProps) {
  return (
    <div role="radiogroup" aria-label="Цвет заметки" className="flex items-center gap-1">
      {NOTE_COLORS.map((preset) => {
        const isActive = preset.id === value;

        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={preset.label}
            title={preset.label}
            onClick={() => onChange(preset.id)}
            className="grid size-6 place-items-center rounded-full"
          >
            <span
              className={cn(
                'size-4 rounded-full border transition-transform hover:scale-110',
                isActive
                  ? 'border-transparent outline-2 outline-offset-2 outline-accent'
                  : 'border-line',
              )}
              style={{ backgroundColor: preset.value ?? 'var(--bg-subtle)' }}
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}

/** Правая колонка: Markdown-редактор, просмотр, теги, цвет и закрепление. */
export function NoteEditor({ note, isSaving, onPatch, onDelete, onBack }: NoteEditorProps) {
  const [pane, setPane] = useState<EditorPane>('write');
  const [tagInput, setTagInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setPane('write');
    setTagInput('');
  }, [note.id]);

  const handleCommand = (command: MarkdownCommand): void => {
    const textarea = textareaRef.current;
    const selectionStart = textarea ? textarea.selectionStart : note.content.length;
    const selectionEnd = textarea ? textarea.selectionEnd : note.content.length;
    const edit = applyMarkdownCommand(note.content, selectionStart, selectionEnd, command);

    onPatch({ content: edit.value });
    setPane('write');

    window.requestAnimationFrame(() => {
      const next = textareaRef.current;

      if (next) {
        next.focus();
        next.setSelectionRange(edit.selectionStart, edit.selectionEnd);
      }
    });
  };

  const addTags = (raw: string): void => {
    const candidates = raw
      .split(/[,;]+/)
      .map((value) => value.trim().replace(/^#+/, '').replace(/\s+/g, ' '))
      .filter(Boolean);

    if (candidates.length === 0) {
      return;
    }

    const next = [...note.tags];

    candidates.forEach((candidate) => {
      const tag = candidate.slice(0, NOTE_TAG_MAX_LENGTH).trim();

      if (
        !tag ||
        next.length >= NOTE_MAX_TAGS ||
        next.some((entry) => entry.toLowerCase() === tag.toLowerCase())
      ) {
        return;
      }

      next.push(tag);
    });

    if (next.length !== note.tags.length) {
      onPatch({ tags: next });
    }
  };

  const removeTag = (tag: string): void => {
    onPatch({ tags: note.tags.filter((entry) => entry !== tag) });
  };

  const stats = countNoteContent(note.content);
  const noteColor = getNoteColor(note.color).value;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-1 border-b border-line px-2.5 py-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="К списку заметок"
          title="К списку заметок"
          className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink lg:hidden"
        >
          <ArrowLeft size={16} aria-hidden />
        </button>

        <button
          type="button"
          onClick={() => onPatch({ isPinned: !note.isPinned })}
          aria-pressed={note.isPinned}
          aria-label={note.isPinned ? 'Открепить заметку' : 'Закрепить заметку'}
          title={note.isPinned ? 'Открепить заметку' : 'Закрепить заметку'}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium transition-colors',
            note.isPinned
              ? 'bg-warning-soft text-warning'
              : 'text-ink-muted hover:bg-surface-hover hover:text-ink',
          )}
        >
          {note.isPinned ? (
            <Pin size={14} fill="currentColor" aria-hidden />
          ) : (
            <PinOff size={14} aria-hidden />
          )}
          <span className="hidden sm:inline">
            {note.isPinned ? 'Закреплена' : 'Закрепить'}
          </span>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <div
            role="group"
            aria-label="Режим редактора"
            className="flex items-center gap-0.5 rounded-md border border-line bg-subtle p-0.5"
          >
            <button
              type="button"
              onClick={() => setPane('write')}
              aria-pressed={pane === 'write'}
              aria-label="Режим редактирования"
              className={cn(
                'inline-flex h-7 items-center gap-1 rounded-sm px-2 text-[11.5px] font-medium transition-colors',
                pane === 'write'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              <Pencil size={13} aria-hidden />
              <span className="hidden sm:inline">Текст</span>
            </button>

            <button
              type="button"
              onClick={() => setPane('preview')}
              aria-pressed={pane === 'preview'}
              aria-label="Просмотр Markdown"
              className={cn(
                'inline-flex h-7 items-center gap-1 rounded-sm px-2 text-[11.5px] font-medium transition-colors',
                pane === 'preview'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              <Eye size={13} aria-hidden />
              <span className="hidden sm:inline">Просмотр</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onDelete}
            aria-label="Удалить заметку"
            title="Удалить заметку"
            className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </div>
      </div>

      <div
        className="border-b border-line px-4 pt-3 pb-2"
        style={noteColor ? { backgroundColor: `${noteColor}0d` } : undefined}
      >
        <input
          type="text"
          value={note.title}
          maxLength={160}
          placeholder="Заголовок заметки"
          aria-label="Заголовок заметки"
          className="w-full bg-transparent text-[18px] leading-tight font-semibold text-ink placeholder:text-ink-muted focus:outline-none sm:text-[20px]"
          onChange={(event) => onPatch({ title: event.target.value })}
        />
      </div>

      {pane === 'write' ? <NoteToolbar onCommand={handleCommand} /> : null}

      <div className="min-h-0 flex-1">
        {pane === 'write' ? (
          <textarea
            ref={textareaRef}
            value={note.content}
            placeholder={'Начните писать…\n\n# Заголовок\n- [ ] Чекбокс\n**Жирный** текст и `код`'}
            aria-label="Текст заметки в Markdown"
            spellCheck
            className="h-full min-h-[45vh] w-full resize-none bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-ink placeholder:text-ink-muted focus:outline-none lg:min-h-0"
            onChange={(event) => onPatch({ content: event.target.value })}
            onKeyDown={(event) => {
              if (!(event.ctrlKey || event.metaKey) || event.shiftKey) {
                return;
              }

              const key = event.key.toLowerCase();

              if (key === 'b') {
                event.preventDefault();
                handleCommand('bold');
              }

              if (key === 'i') {
                event.preventDefault();
                handleCommand('italic');
              }
            }}
          />
        ) : (
          <div className="h-full overflow-y-auto px-4 py-3">
            {note.content.trim() ? (
              <div
                className="md-preview"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(note.content) }}
              />
            ) : (
              <p className="text-[12.5px] text-ink-muted">
                Пока нечего показывать — напишите что-нибудь в режиме «Текст».
              </p>
            )}
          </div>
        )}
      </div>



      <footer className="border-t border-line px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {note.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-[11px] text-ink-soft"
            >
              #{tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Удалить тег «${tag}»`}
                className="grid size-3.5 place-items-center rounded-full text-ink-muted transition-colors hover:bg-surface-hover hover:text-danger"
              >
                <X size={10} aria-hidden />
              </button>
            </span>
          ))}

          <input
            type="text"
            value={tagInput}
            maxLength={NOTE_TAG_MAX_LENGTH}
            placeholder={note.tags.length >= NOTE_MAX_TAGS ? 'Лимит тегов' : 'Добавить тег…'}
            aria-label="Добавить тег"
            disabled={note.tags.length >= NOTE_MAX_TAGS}
            className="h-6 min-w-28 flex-1 bg-transparent text-[11.5px] text-ink placeholder:text-ink-muted focus:outline-none disabled:opacity-50"
            onChange={(event) => setTagInput(event.target.value)}
            onBlur={() => {
              addTags(tagInput);
              setTagInput('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ',') {
                event.preventDefault();
                addTags(tagInput);
                setTagInput('');
              }

              if (event.key === 'Backspace' && !tagInput && note.tags.length > 0) {
                removeTag(note.tags[note.tags.length - 1]);
              }
            }}
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <NoteColorPicker value={note.color} onChange={(color) => onPatch({ color })} />

          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-ink-muted">
            {isSaving ? (
              <span className="inline-flex items-center gap-1 text-ink-soft">
                <span className="size-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
                Сохраняем…
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-success">
                <Check size={12} aria-hidden />
                Сохранено
              </span>
            )}

            <span aria-hidden>·</span>
            <span>
              {stats.words} слов · {stats.characters} символов
            </span>
            <span className="hidden sm:inline" aria-hidden>
              ·
            </span>
            <span className="hidden sm:inline">{formatNoteUpdatedAt(note.updatedAt)}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

