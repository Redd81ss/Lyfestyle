const CODE_TOKEN = '\u0000';
const LINK_TOKEN = '\u0001';

/** Экранирует HTML перед вставкой пользовательского текста в разметку. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Разрешаем только безопасные схемы ссылок. */
function isSafeLink(url: string): boolean {
  return /^(https?:\/\/|mailto:|#|\/)/i.test(url.trim());
}

/** Инлайновая разметка: код, ссылки, жирный, курсив, зачёркивание. */
function renderInline(source: string): string {
  const codeChunks: string[] = [];
  const linkChunks: string[] = [];

  let text = source.replace(/`([^`\n]+)`/g, (_match, code: string) => {
    codeChunks.push(`<code>${escapeHtml(code)}</code>`);
    return `${CODE_TOKEN}${codeChunks.length - 1}${CODE_TOKEN}`;
  });

  text = escapeHtml(text);

  // Ссылки выносим в плейсхолдеры: подчёркивания и звёздочки в URL
  // не должны попадать под правила курсива и жирного текста.
  text = text.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (match, label: string, url: string) => {
      const decodedUrl = url.replace(/&amp;/g, '&');

      if (!isSafeLink(decodedUrl)) {
        return match;
      }

      linkChunks.push(
        `<a href="${url}" target="_blank" rel="noreferrer noopener">${label}</a>`,
      );
      return `${LINK_TOKEN}${linkChunks.length - 1}${LINK_TOKEN}`;
    },
  );

  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  text = text.replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>');

  text = text.replace(
    new RegExp(`${LINK_TOKEN}(\\d+)${LINK_TOKEN}`, 'g'),
    (_match, index: string) => linkChunks[Number(index)] ?? '',
  );

  return text.replace(
    new RegExp(`${CODE_TOKEN}(\\d+)${CODE_TOKEN}`, 'g'),
    (_match, index: string) => codeChunks[Number(index)] ?? '',
  );
}

function isBlockStart(line: string): boolean {
  return (
    /^\s*```/.test(line) ||
    /^#{1,6}\s+/.test(line) ||
    /^\s*(---|\*\*\*|___)\s*$/.test(line) ||
    /^\s*>\s?/.test(line) ||
    /^\s*[-*+]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line)
  );
}

/**
 * Минимальный безопасный Markdown-рендерер без внешних зависимостей:
 * заголовки, списки, чекбоксы, код, цитаты, ссылки, выделение текста.
 */
export function renderMarkdown(source: string): string {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const html: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (line.trim() === '') {
      index += 1;
      continue;
    }

    const fence = line.match(/^\s*```(\w*)\s*$/);

    if (fence) {
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }

      if (index < lines.length) {
        index += 1;
      }

      const language = fence[1] ? ` data-lang="${escapeHtml(fence[1])}"` : '';
      html.push(`<pre><code${language}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);

    if (heading) {
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
      html.push('<hr />');
      index += 1;
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];

      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }

      html.push(
        `<blockquote>${quoteLines.map((entry) => `<p>${renderInline(entry)}</p>`).join('')}</blockquote>`,
      );
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];

      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        const item = lines[index].replace(/^\s*[-*+]\s+/, '');
        const task = item.match(/^\[( |x|X)\]\s+(.*)$/);

        if (task) {
          const checked = task[1].toLowerCase() === 'x';
          items.push(
            `<li class="md-task"><input type="checkbox" disabled${checked ? ' checked' : ''} /><span>${renderInline(task[2])}</span></li>`,
          );
        } else {
          items.push(`<li>${renderInline(item)}</li>`);
        }

        index += 1;
      }

      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];

      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
        items.push(`<li>${renderInline(lines[index].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        index += 1;
      }

      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const paragraph: string[] = [];

    while (
      index < lines.length &&
      lines[index].trim() !== '' &&
      !isBlockStart(lines[index])
    ) {
      paragraph.push(renderInline(lines[index]));
      index += 1;
    }

    html.push(`<p>${paragraph.join('<br />')}</p>`);
  }

  return html.join('\n');
}

/** Плоский текст для превью в списке заметок. */
export function stripMarkdown(source: string, maxLength = 140): string {
  const plain = source
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/[*_~]{1,3}/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) {
    return plain;
  }

  return `${plain.slice(0, maxLength).trimEnd()}…`;
}
