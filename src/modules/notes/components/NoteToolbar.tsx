import {
  Bold,
  Code2,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Quote,
  Strikethrough,
} from 'lucide-react';

import type { MarkdownCommand } from '../formatting';

interface ToolbarButton {
  command: MarkdownCommand;
  label: string;
  icon: typeof Bold;
}

const GROUPS: readonly ToolbarButton[][] = [
  [
    { command: 'heading-1', label: 'Заголовок 1', icon: Heading1 },
    { command: 'heading-2', label: 'Заголовок 2', icon: Heading2 },
  ],
  [
    { command: 'bold', label: 'Жирный (Ctrl+B)', icon: Bold },
    { command: 'italic', label: 'Курсив (Ctrl+I)', icon: Italic },
    { command: 'strike', label: 'Зачёркнутый', icon: Strikethrough },
  ],
  [
    { command: 'bulleted-list', label: 'Маркированный список', icon: List },
    { command: 'numbered-list', label: 'Нумерованный список', icon: ListOrdered },
    { command: 'task-list', label: 'Чекбоксы', icon: ListChecks },
  ],
  [
    { command: 'quote', label: 'Цитата', icon: Quote },
    { command: 'inline-code', label: 'Код в строке', icon: Code2 },
    { command: 'code-block', label: 'Блок кода', icon: Code2 },
    { command: 'link', label: 'Ссылка', icon: Link2 },
  ],
];

interface NoteToolbarProps {
  onCommand: (command: MarkdownCommand) => void;
}

/** Панель Markdown-форматирования над редактором заметки. */
export function NoteToolbar({ onCommand }: NoteToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-line bg-subtle/60 px-2 py-1.5">
      {GROUPS.map((group, groupIndex) => (
        <div key={groupIndex} className="flex items-center gap-0.5">
          {groupIndex > 0 ? (
            <span className="mx-1 h-4 w-px bg-line" aria-hidden />
          ) : null}

          {group.map((button) => {
            const Icon = button.icon;

            return (
              <button
                key={`${button.command}-${button.label}`}
                type="button"
                onClick={() => onCommand(button.command)}
                aria-label={button.label}
                title={button.label}
                className="grid size-7 place-items-center rounded-md text-ink-soft transition-colors hover:bg-surface hover:text-ink"
              >
                <Icon size={15} aria-hidden />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
