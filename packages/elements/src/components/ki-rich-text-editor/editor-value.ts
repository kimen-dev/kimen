import { absoluteHttpOrigin, offendingScheme } from '../../utils/url-scheme';
import { decodeMarkdownText } from '../ki-markdown/ki-markdown.behavior';
import { type MarkdownInline, parseInline } from '../ki-markdown/ki-markdown.inline';
import {
  appendRun,
  type Block,
  type BlockKind,
  emptyBlock,
  type Marks,
  type Run,
} from './editor-model';

type Destination = (url: string) => string | undefined;

export function linkDestination(
  source: string,
  base: string | URL,
  origins?: readonly string[],
): string | undefined {
  const value = source.trim();
  if (!value || offendingScheme(value) !== null) return undefined;
  if (origins !== undefined) {
    const origin = absoluteHttpOrigin(value);
    return origin && origins.includes(origin) ? value : undefined;
  }
  return URL.canParse(value, base) ? value : undefined;
}

/** The read-only subset of DOM nodes needed by the sanitizer. */
export interface ContentNode {
  readonly nodeType: number;
  readonly nodeName: string;
  readonly namespaceURI?: string | null;
  readonly childNodes: ArrayLike<ContentNode>;
  readonly textContent: string | null;
  getAttribute?(name: string): string | null;
}

const discarded = new Set([
  'applet',
  'audio',
  'base',
  'button',
  'canvas',
  'embed',
  'frame',
  'frameset',
  'iframe',
  'img',
  'input',
  'link',
  'meta',
  'noscript',
  'object',
  'script',
  'select',
  'style',
  'template',
  'textarea',
  'video',
]);
const blocks = /^(?:p|h[1-6]|ul|ol|blockquote)$/u;
const containers =
  /^(?:address|article|aside|dd|div|dl|dt|fieldset|figure|footer|form|header|main|nav|pre|section|table|tbody|td|th|tr)$/u;

function tag(node: ContentNode): string | undefined {
  if (node.nodeType !== 1 || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') return undefined;
  const name = node.nodeName.toLowerCase();
  return discarded.has(name) ? undefined : name;
}

export function fromHtmlTree(
  nodes: ArrayLike<ContentNode>,
  destination: Destination,
  editing = false,
): Block[] {
  const result: Block[] = [];
  let runs: Run[] = [];

  function flush(kind?: BlockKind): void {
    if (kind || runs.some((run) => run.text.trim())) {
      result.push({ kind: kind ?? 'p', runs });
    }
    runs = [];
  }

  function visit(
    children: ArrayLike<ContentNode>,
    marks: Marks,
    depth: number,
    kind?: BlockKind,
  ): void {
    if (depth > 64) return;
    for (const node of Array.from(children)) {
      if (node.nodeType === 3) {
        appendRun(runs, { ...marks, text: node.textContent ?? '' });
        continue;
      }
      const name = tag(node);
      if (!name) continue;
      if (name === 'br') {
        if (editing && node.getAttribute?.('data-editor-caret') === '') continue;
        // Browsers use a lone BR to make an empty editable block selectable.
        if (children.length > 1 || runs.length) appendRun(runs, { ...marks, text: '\n' });
      } else if (name === 'ul' || name === 'ol') {
        flush(runs.length ? kind : undefined);
        visit(node.childNodes, marks, depth + 1, name);
        flush(runs.length ? name : undefined);
      } else if (blocks.test(name) || containers.test(name) || name === 'li') {
        flush(runs.length ? kind : undefined);
        const block =
          kind === 'ul' || kind === 'ol' || kind === 'blockquote'
            ? kind
            : blocks.test(name)
              ? (name as BlockKind)
              : 'p';
        const start = result.length;
        visit(node.childNodes, marks, depth + 1, block);
        if (runs.length || result.length === start) flush(block);
      } else {
        const next = { ...marks };
        if (name === 'strong' || name === 'b') next.bold = true;
        if (name === 'em' || name === 'i') next.italic = true;
        if (name === 'code') next.code = true;
        if (name === 'a') next.href = destination(node.getAttribute?.('href') ?? '');
        visit(node.childNodes, next, depth + 1, kind);
      }
    }
  }

  visit(nodes, {}, 0);
  flush();
  return result.length ? result : [emptyBlock];
}

const references = new Map();

function markdownRuns(tokens: readonly MarkdownInline[], destination: Destination): Run[] {
  const runs: Run[] = [];
  function visit(children: readonly MarkdownInline[], marks: Marks): void {
    for (const token of children) {
      switch (token.type) {
        case 'br':
          appendRun(runs, { ...marks, text: '\n' });
          break;
        case 'text':
          appendRun(runs, { ...marks, text: decodeMarkdownText(token.text) });
          break;
        case 'literal':
          appendRun(runs, { ...marks, text: token.text });
          break;
        case 'codespan':
          appendRun(runs, { ...marks, code: true, text: token.text });
          break;
        case 'strong':
          visit(token.tokens, { ...marks, bold: true });
          break;
        case 'em':
          visit(token.tokens, { ...marks, italic: true });
          break;
        case 'link':
          visit(token.tokens, { ...marks, href: destination(decodeMarkdownText(token.href)) });
          break;
        case 'del':
        case 'image':
          visit(token.tokens, marks);
          break;
      }
    }
  }

  visit(tokens, {});
  return runs;
}

// CommonMark folds newlines in code spans. The editor uses a backslash and
// newline for an explicit break, with paired backslashes for literal ones.
function editorCode(source: string): string {
  return source.replace(/\\*\n/gu, (line) => {
    const count = line.length - 1;
    return count % 2 ? '\\'.repeat((count - 1) / 2) + '\n' : line.slice(0, -1) + ' ';
  });
}

export function fromMarkdown(source: string, destination: Destination): Block[] {
  const result: Block[] = [];
  let paragraph = '';
  function add(kind: BlockKind, text: string): void {
    result.push({
      kind,
      runs: markdownRuns(parseInline(text, references, 0, false, editorCode), destination),
    });
  }
  function flush(): void {
    if (paragraph) add('p', paragraph);
    paragraph = '';
  }
  const lines = source.replace(/\r\n?/gu, '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index] ?? '';
    let tail = line;
    // An unescaped terminal backslash continues the block with a Markdown break.
    while (/(?:^|[^\\])(?:\\\\)*\\$/u.test(tail) && index < lines.length - 1) {
      tail = lines[++index] ?? '';
      line += '\n' + tail;
    }
    const prefix = /^ {0,3}(#{1,6}|>|[-+*]|\d{1,9}[.)])(?:[ \t]+|$)/u.exec(line);
    if (prefix?.[1]) {
      flush();
      const marker = prefix[1];
      const kind = marker.startsWith('#')
        ? (`h${String(marker.length)}` as BlockKind)
        : marker === '>'
          ? 'blockquote'
          : /^\d/u.test(marker)
            ? 'ol'
            : 'ul';
      add(kind, line.slice(prefix[0].length));
    } else if (!line.trim()) {
      flush();
    } else {
      paragraph += (paragraph ? '\n' : '') + line;
    }
  }
  flush();
  return result.length ? result : [emptyBlock];
}

const htmlEntities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\u00a0': '&nbsp;',
};

function encodeEntity(character: string): string {
  return htmlEntities[character] ?? character;
}

function escapeHtml(text: string, quotedAttribute = false): string {
  return text.replace(quotedAttribute ? /[&<>"\u00a0]/gu : /[&<>\u00a0]/gu, encodeEntity);
}

type Wrapper = 'strong' | 'em' | 'code' | 'link';
type Inline = string | { kind: Wrapper; href?: string | undefined; children: Inline[] };

function groupedRuns(runs: readonly Run[]): Inline[] {
  const root: Inline[] = [];
  const stack: Exclude<Inline, string>[] = [];
  for (const run of runs) {
    if (!run.text) continue;
    const kinds: Wrapper[] = [];
    if (run.href) kinds.push('link');
    if (run.bold) kinds.push('strong');
    if (run.italic) kinds.push('em');
    if (run.code) kinds.push('code');
    let index = 0;
    while (
      index < kinds.length &&
      stack[index]?.kind === kinds[index] &&
      (kinds[index] !== 'link' || stack[index]?.href === run.href)
    ) {
      index++;
    }
    stack.length = index;
    for (const kind of kinds.slice(index)) {
      const wrapper = { kind, href: kind === 'link' ? run.href : undefined, children: [] };
      (stack.at(-1)?.children ?? root).push(wrapper);
      stack.push(wrapper);
    }
    (stack.at(-1)?.children ?? root).push(run.text);
  }
  return root;
}

function inlineHtml(tokens: readonly Inline[], skipLinks: boolean): string {
  return tokens
    .map((token) => {
      if (typeof token === 'string') return escapeHtml(token).replaceAll('\n', '<br>');
      const body = inlineHtml(token.children, skipLinks);
      if (token.kind === 'link') {
        const href = escapeHtml(token.href ?? '', true);
        return `<a href="${href}"${skipLinks ? ' tabindex="-1"' : ''}>${body}</a>`;
      }
      return `<${token.kind}>${body}</${token.kind}>`;
    })
    .join('');
}

function isList(kind: BlockKind): boolean {
  return kind === 'ul' || kind === 'ol';
}

export function toHtml(document: readonly Block[], editing = false, focusLinks = false): string {
  if (!editing && document.length === 1 && document[0]?.kind === 'p' && !document[0].runs.length)
    return '';
  let html = '';
  let list: BlockKind | undefined;
  for (const { kind, runs } of document) {
    if (list !== kind) {
      if (list) html += `</${list}>`;
      list = isList(kind) ? kind : undefined;
      if (list) html += `<${list}>`;
    }
    const tag = list ? 'li' : kind;
    const body = inlineHtml(groupedRuns(runs), editing && !focusLinks);
    const tail = editing && runs.at(-1)?.text.endsWith('\n') ? '<br data-editor-caret="">' : '';
    html += `<${tag}>${body || (editing ? '<br>' : '')}${tail}</${tag}>`;
  }
  return list ? html + `</${list}>` : html;
}

function escapeMarkdown(text: string): string {
  return text.replace(/[&\\`*_[\]<>#!~+-]/gu, (character) =>
    character === '&' ? encodeEntity(character) : '\\' + character,
  );
}

function markdownBreaks(text: string): string {
  return text.replaceAll('\n', '\\' + '\n');
}

function markdownEntity(character: string): string {
  return `&#${String(character.codePointAt(0))};`;
}

function markdownPunctuation(character = ''): boolean {
  return /[!-/:-@[-`{-~]|\p{P}/u.test(character);
}

function inlineMarkdown(tokens: readonly Inline[], marked = false, tight = false): string {
  const parts = tokens.map((token, index) => {
    if (typeof token === 'string') {
      const text = escapeMarkdown(token);
      const body = tight ? text.replace(/^\s|\s$/gu, markdownEntity) : text;
      return markdownBreaks(body);
    }
    if (token.kind === 'code') {
      const text = token.children.filter((child) => typeof child === 'string').join('');
      const length = Math.max(0, ...Array.from(text.matchAll(/`+/gu), (match) => match[0].length));
      const fence = '`'.repeat(length + 1);
      const body = /^`|`$|^ .* $/u.test(text) ? ` ${text} ` : text;
      return (
        fence + body.replace(/\\*\n/gu, (line) => '\\'.repeat(line.length * 2 - 1) + '\n') + fence
      );
    }
    const onlyChild = token.children.length === 1 ? token.children[0] : undefined;
    if (token.kind === 'strong' && typeof onlyChild === 'object' && onlyChild.kind === 'em') {
      return '***' + inlineMarkdown(onlyChild.children, true, true) + '***';
    }
    const body = inlineMarkdown(
      token.children,
      token.kind === 'strong' || marked,
      token.kind !== 'link',
    );
    if (token.kind === 'link') {
      const url = (token.href ?? '').replace(/[& <>]/gu, (character) =>
        character === '&' ? encodeEntity(character) : encodeURIComponent(character),
      );
      return `[${body}](<${url.replaceAll('\\', '\\\\')}>)`;
    }
    // Alternate delimiter types where strong and emphasis would touch.
    const adjacent = [tokens[index - 1], tokens[index + 1]].some(
      (other) => typeof other === 'object' && (other.kind === 'strong' || other.kind === 'em'),
    );
    const mark = token.kind === 'strong' ? '**' : marked || adjacent ? '_' : '*';
    return mark + body + mark;
  });
  // Entity references supply punctuation beside a delimiter without changing
  // the displayed text. This lets nested marks touch an ordinary word.
  return parts
    .map((part, index) => {
      if (typeof tokens[index] !== 'string') return part;
      const opening = /^(\*+|_+)([^\s])/u.exec(parts[index + 1] ?? '');
      const closing = /([^\s])(\*+|_+)$/u.exec(parts[index - 1] ?? '');
      if (opening && (opening[1]?.startsWith('_') || markdownPunctuation(opening[2]))) {
        part = part.replace(/[^\s\p{P}]$/u, markdownEntity);
      }
      if (closing && (closing[2]?.startsWith('_') || markdownPunctuation(closing[1]))) {
        part = part.replace(/^[^\s\p{P}]/u, markdownEntity);
      }
      return part;
    })
    .join('');
}

export function toMarkdown(document: readonly Block[]): string {
  let markdown = '';
  let previous: BlockKind | undefined;
  let number = 0;
  for (const { kind, runs } of document) {
    let body = inlineMarkdown(groupedRuns(runs));
    if (kind === 'p') body = body.replace(/^(\s*\d{1,9})([.)])(?=\s)/u, '$1\\$2');
    if (previous) markdown += previous === kind && isList(kind) ? '\n' : '\n\n';
    if (kind === 'ol') {
      number = previous === 'ol' ? number + 1 : 1;
      markdown += `${String(number)}. ${body}`;
    } else if (kind === 'ul' || kind === 'blockquote') {
      markdown += (kind === 'ul' ? '- ' : '> ') + body;
    } else if (kind !== 'p') {
      markdown += '#'.repeat(Number(kind[1])) + ' ' + body;
    } else {
      markdown += body;
    }
    previous = kind;
  }
  return markdown;
}
