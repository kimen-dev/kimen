import { describe, expect, it } from 'vitest';
import {
  type Block,
  caret,
  documentText,
  EditorHistory,
  linkSpan,
  markSelection,
  replaceSelection,
  runAt,
  splitBlock,
  type Span,
} from './editor-model';
import {
  type ContentNode,
  fromHtmlTree,
  fromMarkdown,
  linkDestination as resolveLink,
  toHtml,
  toMarkdown,
} from './editor-value';

const linkDestination = (source: string, origins?: readonly string[]): string | undefined =>
  resolveLink(source, 'https://kimen.dev/', origins);

function el(
  name: string,
  children: ContentNode[],
  attrs: Record<string, string> = {},
): ContentNode {
  return {
    nodeType: 1,
    nodeName: name.toUpperCase(),
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    childNodes: children,
    textContent: null,
    getAttribute: (key) => attrs[key] ?? null,
  };
}

function text(textContent: string): ContentNode {
  return { nodeType: 3, nodeName: '#text', childNodes: [], textContent };
}

const span = (start: number, end = start): Span => ({
  anchor: { block: 0, offset: start },
  focus: { block: 0, offset: end },
});

const paragraph = (value: string): Block => ({ kind: 'p', runs: [{ text: value }] });

describe('rich text value', () => {
  it('rebuilds only allowed HTML, removing active subtrees and arbitrary attributes', () => {
    const source = el('template', [
      el('div', [
        text('Release '),
        el('b', [text('<notes>')], { style: 'color:red' }),
        el('script', [text('discard me')]),
        el('a', [text(' rejected')], { href: 'JaVa\tScRiPt:' }),
      ]),
      el('ul', [
        el('li', [el('a', [text('Guide')], { href: '/guide?a=1&b=2', target: '_blank' })]),
      ]),
      { ...el('svg', [text('foreign')]), namespaceURI: 'http://www.w3.org/2000/svg' },
    ]);
    expect(toHtml(fromHtmlTree(source.childNodes, linkDestination))).toBe(
      '<p>Release <strong>&lt;notes&gt;</strong> rejected</p><ul><li><a href="/guide?a=1&amp;b=2">Guide</a></li></ul>',
    );
  });

  it('escapes quoted link attributes in both the value and the editable surface', () => {
    const source = el('p', [el('a', [text('Guide')], { href: 'https://kimen.dev/?q="guide"' })]);
    const blocks = fromHtmlTree([source], linkDestination);
    expect(toHtml(blocks)).toBe(
      '<p><a href="https://kimen.dev/?q=&quot;guide&quot;">Guide</a></p>',
    );
    expect(toHtml(blocks, true)).toBe(
      '<p><a href="https://kimen.dev/?q=&quot;guide&quot;" tabindex="-1">Guide</a></p>',
    );
  });

  it('requires an absolute allowed origin when the surface supplies a link scope', () => {
    const scope = (url: string) => linkDestination(url, ['https://kimen.dev']);
    expect(
      toHtml(
        fromMarkdown(
          '[home](https://kimen.dev/a) [local](/a) [external](https://example.test/a)',
          scope,
        ),
      ),
    ).toBe('<p><a href="https://kimen.dev/a">home</a> local external</p>');
    expect(linkDestination('data:text/plain,hello')).toBeUndefined();
    expect(linkDestination('https://')).toBeUndefined();
  });

  it('round-trips headings, marks, code, links, lists and quotes in Markdown', () => {
    const markdown =
      '# Release\n\n**bold** and *italic* with `code` and [link](/guide)\n\n- One\n- Two\n\n1. Three\n\n> Quote';
    const blocks = fromMarkdown(markdown, linkDestination);
    expect(toHtml(blocks)).toBe(
      '<h1>Release</h1><p><strong>bold</strong> and <em>italic</em> with <code>code</code> and <a href="/guide">link</a></p><ul><li>One</li><li>Two</li></ul><ol><li>Three</li></ol><blockquote>Quote</blockquote>',
    );
    expect(fromMarkdown(toMarkdown(blocks), linkDestination)).toEqual(blocks);
    expect(toHtml(fromMarkdown('<img src=x>', linkDestination))).toBe('<p>&lt;img src=x&gt;</p>');
  });

  it('reloads combined bold and italic in the middle of a word', () => {
    const bold = markSelection([paragraph('Example')], span(2, 4), 'bold', true);
    const blocks = markSelection(bold, span(2, 4), 'italic', true);
    expect(toHtml(fromMarkdown(toMarkdown(blocks), linkDestination))).toBe(
      '<p>Ex<strong><em>am</em></strong>ple</p>',
    );
  });

  it.each([
    [
      { text: 'ex' },
      { text: 'am', bold: true, italic: true },
      { text: 'p', bold: true },
      { text: 'le' },
    ],
    [
      { text: 'ex' },
      { text: 'a', bold: true },
      { text: 'mp', bold: true, italic: true },
      { text: 'le' },
    ],
    [{ text: 'ex' }, { text: 'am', bold: true, italic: true, code: true }, { text: 'ple' }],
    [{ text: 'one' }, { text: '/two', bold: true }, { text: 'three' }],
  ] as const)('reloads adjoining text and formatted runs (%j)', (...runs) => {
    const blocks: Block[] = [{ kind: 'p', runs }];
    expect(toHtml(fromMarkdown(toMarkdown(blocks), linkDestination))).toBe(toHtml(blocks));
  });

  it.each(['first\nsecond', 'first\\\nsecond', '\nfirst\n'])(
    'reloads editor line breaks inside code (%j)',
    (text) => {
      const blocks: Block[] = [{ kind: 'p', runs: [{ text, code: true }] }];
      expect(toHtml(fromMarkdown(toMarkdown(blocks), linkDestination))).toBe(toHtml(blocks));
    },
  );

  it('preserves line breaks inside a quote and escaped backslashes at block boundaries', () => {
    const blocks: Block[] = [
      { kind: 'blockquote', runs: [{ text: 'first\nsecond' }] },
      paragraph('path\\'),
      paragraph('new paragraph'),
    ];
    expect(toHtml(fromMarkdown(toMarkdown(blocks), linkDestination))).toBe(toHtml(blocks));
  });

  it('merges neighboring Markdown delimiters across differently formatted runs', () => {
    const blocks: Block[] = [
      {
        kind: 'p',
        runs: [
          { text: 'strong ', bold: true },
          { text: 'both', bold: true, italic: true },
          { text: ' italic', italic: true },
        ],
      },
    ];
    expect(toHtml(fromMarkdown(toMarkdown(blocks), linkDestination))).toBe(toHtml(blocks));
  });
});

describe('rich text edit model', () => {
  it('toggles a mark over only the selected characters in either direction', () => {
    const draft = [paragraph('Release notes')];
    const selection = span(7, 0);
    const marked = markSelection(draft, selection, 'bold', true);
    expect(toHtml(marked)).toBe('<p><strong>Release</strong> notes</p>');
    expect(markSelection(marked, selection, 'bold', undefined)).toEqual(draft);
  });

  it('merges inline paste into the surrounding paragraph', () => {
    const edited = replaceSelection([paragraph('a--z')], span(1, 3), [paragraph('first')]);
    expect(toHtml(edited.blocks)).toBe('<p>afirstz</p>');
    expect(edited.selection.focus).toEqual({ block: 0, offset: 6 });
  });

  it.each(['ul', 'ol', 'h2', 'blockquote'] as const)(
    'preserves pasted %s blocks between the surviving prefix and suffix',
    (kind) => {
      const paste: Block[] = [
        { kind, runs: [{ text: 'First' }] },
        { kind, runs: [{ text: 'Second' }] },
      ];
      const edited = replaceSelection([paragraph('Before --after')], span(7, 9), paste);
      expect(toHtml(edited.blocks)).toBe('<p>Before </p>' + toHtml(paste) + '<p>after</p>');
      expect(edited.selection.focus).toEqual({ block: 2, offset: 6 });
      expect(documentText(edited.blocks)).toBe('Before \nFirst\nSecond\nafter');
    },
  );

  it('looks up the actual side of a mark boundary and expands the second adjacent link', () => {
    const blocks: Block[] = [
      {
        kind: 'p',
        runs: [
          { text: 'One', href: '/one' },
          { text: 'Two', href: '/two' },
          { text: 'Bold', bold: true },
          { text: 'plain' },
        ],
      },
    ];
    const start = { block: 0, offset: 3, affinity: 'forward' } as const;
    expect(runAt(blocks, start)?.href).toBe('/two');
    const selected = linkSpan(blocks, caret(start));
    expect(toHtml(markSelection(blocks, selected, 'href', '/updated'))).toBe(
      '<p><a href="/one">One</a><a href="/updated">Two</a><strong>Bold</strong>plain</p>',
    );
    expect(runAt(blocks, { block: 0, offset: 10, affinity: 'forward' })).toEqual({ text: 'plain' });
  });

  it.each(['ul', 'ol', 'blockquote'] as const)(
    'deletes the selection on Enter when it begins in an empty %s block',
    (kind) => {
      const blocks: Block[] = [{ kind, runs: [] }, paragraph('remove rest')];
      const edited = splitBlock(blocks, {
        anchor: { block: 0, offset: 0 },
        focus: { block: 1, offset: 7 },
      });
      expect(documentText(edited.blocks)).toBe('\nrest');
      expect(edited.selection).toEqual(caret({ block: 1, offset: 0 }));
      expect(edited.blocks.map((block) => block.kind)).toEqual([kind, kind]);
    },
  );

  it('separates undo groups across a caret-only formatting command', () => {
    const initial = { blocks: [paragraph('')], selection: span(0) };
    const typed = { blocks: [paragraph('a')], selection: span(1) };
    const marked = {
      blocks: [{ kind: 'p', runs: [{ text: 'a' }, { text: 'b', bold: true }] }] as Block[],
      selection: span(2),
    };
    const history = new EditorHistory();
    history.record(initial, typed.selection, 'insertText');
    history.endGroup();
    history.record(typed, marked.selection, 'insertText');
    expect(history.undo(marked)).toEqual(typed);
    expect(history.undo(typed)).toEqual(initial);
  });

  it('keeps the format of a pasted block when replacing an empty paragraph', () => {
    const paste: Block[] = [
      { kind: 'ul', runs: [{ text: 'First' }] },
      { kind: 'ul', runs: [{ text: 'Second' }] },
    ];
    expect(toHtml(replaceSelection([paragraph('')], span(0), paste).blocks)).toBe(
      '<ul><li>First</li><li>Second</li></ul>',
    );
  });

  it('restores selections with undo and redo and drops redo after a new edit', () => {
    const initial = { blocks: [paragraph('A')], selection: span(1) };
    const next = { blocks: [paragraph('AB')], selection: span(2) };
    const history = new EditorHistory();
    history.record(initial);
    expect(history.undo(next)).toEqual(initial);
    expect(history.redo(initial)).toEqual(next);
    history.undo(next);
    history.record(initial);
    expect(history.redo(next)).toBeUndefined();
  });
});
