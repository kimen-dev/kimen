import { h } from '@stencil/core';
import type { BlockKind, Mark } from './editor-model';

export type Tool = BlockKind | Mark | 'link' | 'undo' | 'redo';
export const defaultToolbar = 'bold italic | p h2 ul ol blockquote | link code | undo redo';

const paths: Record<Tool, string> = {
  bold: 'M6 4h7a4 4 0 0 1 0 8H6m0 0h8a4 4 0 0 1 0 8H6V4',
  italic: 'M19 4h-9m4 0-4 16m4 0H5',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6',
  link: 'M10 13l4-4m-6 7-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m5 0 1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  redo: 'm15 14 5-5-5-5m5 5H9a5 5 0 0 0 0 10h3',
  p: 'M18 4h-7a4 4 0 0 0 0 8h2m0-8v16m5-16v16',
  h1: 'M4 5v14m8-14v14M4 12h8m4-1 2-1v9m-2 0h4',
  h2: 'M4 5v14m8-14v14M4 12h8m4-1c0-2 5-2 5 0 0 2-5 3-5 6v2h5',
  h3: 'M4 5v14m8-14v14M4 12h8m4-2h3a2 2 0 0 1 0 4h-2m2 0a2.5 2.5 0 0 1 0 5h-3',
  h4: 'M4 5v14m8-14v14M4 12h8m5-2-2 5h6m-2-3v7',
  h5: 'M4 5v14m8-14v14M4 12h8m8-2h-4v4h3a2.5 2.5 0 0 1 0 5h-3',
  h6: 'M4 5v14m8-14v14M4 12h8m4 4v-3a3 3 0 0 1 3-3m-3 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0',
  ul: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  ol: 'M10 6h10m-10 6h10m-10 6h10M4 3l2-1v5H4m0 10c0-2 3-2 3 0s-3 2-3 5h3',
  blockquote: 'M10 7a5 5 0 0 0-5 5v5h5v-5H5m14-5a5 5 0 0 0-5 5v5h5v-5h-5',
};

const aliases: Record<string, Tool> = {
  paragraph: 'p',
  quote: 'blockquote',
  'bullet-list': 'ul',
  'ordered-list': 'ol',
  'heading-1': 'h1',
  'heading-2': 'h2',
  'heading-3': 'h3',
  'heading-4': 'h4',
  'heading-5': 'h5',
  'heading-6': 'h6',
};

export function toolbarActions(value: string | null | undefined): (Tool | '|')[] {
  const result: (Tool | '|')[] = [];
  for (const token of (value ?? '').split(/[,\s]+/u)) {
    if (token === '|') {
      if (result.length && result.at(-1) !== '|') result.push(token);
      continue;
    }
    const tool = Object.hasOwn(aliases, token) ? aliases[token] : (token as Tool);
    if (tool && Object.hasOwn(paths, tool) && !result.includes(tool)) result.push(tool);
  }
  if (result.at(-1) === '|') result.pop();
  return result;
}

export function toolGlyph(tool: Tool) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={paths[tool]} />
    </svg>
  );
}
