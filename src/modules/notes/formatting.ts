export type MarkdownCommand =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'inline-code'
  | 'code-block'
  | 'heading-1'
  | 'heading-2'
  | 'bulleted-list'
  | 'numbered-list'
  | 'task-list'
  | 'quote'
  | 'link';

export interface MarkdownEdit {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

interface WrapPreset {
  prefix: string;
  suffix: string;
  placeholder: string;
}

const WRAP_PRESETS: Partial<Record<MarkdownCommand, WrapPreset>> = {
  bold: { prefix: '**', suffix: '**', placeholder: 'жирный текст' },
  italic: { prefix: '*', suffix: '*', placeholder: 'курсив' },
  strike: { prefix: '~~', suffix: '~~', placeholder: 'зачёркнутый текст' },
  'inline-code': { prefix: '`', suffix: '`', placeholder: 'код' },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getLineBounds(value: string, start: number, end: number): { start: number; end: number } {
  const lineStart = value.lastIndexOf('\n', Math.max(start - 1, 0)) + 1;
  let lineEnd = value.indexOf('\n', end);

  if (lineEnd === -1) {
    lineEnd = value.length;
  }

  return { start: lineStart, end: lineEnd };
}

function wrapSelection(
  value: string,
  start: number,
  end: number,
  preset: WrapPreset,
): MarkdownEdit {
  const selected = value.slice(start, end);
  const inner = selected || preset.placeholder;
  const inserted = `${preset.prefix}${inner}${preset.suffix}`;

  return {
    value: `${value.slice(0, start)}${inserted}${value.slice(end)}`,
    selectionStart: start + preset.prefix.length,
    selectionEnd: start + preset.prefix.length + inner.length,
  };
}

function prefixLines(
  value: string,
  start: number,
  end: number,
  getPrefix: (lineIndex: number, line: string) => string,
): MarkdownEdit {
  const bounds = getLineBounds(value, start, end);
  const block = value.slice(bounds.start, bounds.end);
  const changed = block
    .split('\n')
    .map((line, lineIndex) => `${getPrefix(lineIndex, line)}${line}`)
    .join('\n');

  return {
    value: `${value.slice(0, bounds.start)}${changed}${value.slice(bounds.end)}`,
    selectionStart: bounds.start,
    selectionEnd: bounds.start + changed.length,
  };
}

function replaceHeading(value: string, start: number, end: number, marker: string): MarkdownEdit {
  const bounds = getLineBounds(value, start, end);
  const block = value.slice(bounds.start, bounds.end);
  const changed = block
    .split('\n')
    .map((line) => `${marker}${line.replace(/^\s*#{1,6}\s+/, '')}`)
    .join('\n');

  return {
    value: `${value.slice(0, bounds.start)}${changed}${value.slice(bounds.end)}`,
    selectionStart: bounds.start,
    selectionEnd: bounds.start + changed.length,
  };
}

/** Применяет команду панели форматирования к тексту и выделению. */
export function applyMarkdownCommand(
  value: string,
  rawStart: number,
  rawEnd: number,
  command: MarkdownCommand,
): MarkdownEdit {
  const start = clamp(Math.min(rawStart, rawEnd), 0, value.length);
  const end = clamp(Math.max(rawStart, rawEnd), 0, value.length);
  const preset = WRAP_PRESETS[command];

  if (preset) {
    return wrapSelection(value, start, end, preset);
  }

  if (command === 'code-block') {
    const selected = value.slice(start, end) || 'код';
    const leadingNewline = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
    const snippet = `${leadingNewline}\`\`\`\n${selected}\n\`\`\`\n`;

    return {
      value: `${value.slice(0, start)}${snippet}${value.slice(end)}`,
      selectionStart: start + leadingNewline.length + 4,
      selectionEnd: start + leadingNewline.length + 4 + selected.length,
    };
  }

  if (command === 'heading-1') {
    return replaceHeading(value, start, end, '# ');
  }

  if (command === 'heading-2') {
    return replaceHeading(value, start, end, '## ');
  }

  if (command === 'bulleted-list') {
    return prefixLines(value, start, end, () => '- ');
  }

  if (command === 'numbered-list') {
    return prefixLines(value, start, end, (index) => `${index + 1}. `);
  }

  if (command === 'task-list') {
    return prefixLines(value, start, end, () => '- [ ] ');
  }

  if (command === 'quote') {
    return prefixLines(value, start, end, () => '> ');
  }

  const label = value.slice(start, end) || 'текст';
  const url = 'https://';
  const snippet = `[${label}](${url})`;
  const urlStart = start + label.length + 3;

  return {
    value: `${value.slice(0, start)}${snippet}${value.slice(end)}`,
    selectionStart: urlStart,
    selectionEnd: urlStart + url.length,
  };
}
