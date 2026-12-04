import { inlinePlainText, parseMarkdown } from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownBlock } from '#kimen-shared/ki-markdown-behavior';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { tokens as materialCheckbox } from './generated/tokens/material3/ki-checkbox.js';
import { tokens as materialCode } from './generated/tokens/material3/ki-code-block.js';
import { tokens as materialDivider } from './generated/tokens/material3/ki-divider.js';
import { tokens as materialLink } from './generated/tokens/material3/ki-link.js';
import { tokens as materialMarkdown } from './generated/tokens/material3/ki-markdown.js';
import { tokens as materialNote } from './generated/tokens/material3/ki-note.js';
import { tokens as onmarsCheckbox } from './generated/tokens/onmars/ki-checkbox.js';
import { tokens as onmarsCode } from './generated/tokens/onmars/ki-code-block.js';
import { tokens as onmarsDivider } from './generated/tokens/onmars/ki-divider.js';
import { tokens as onmarsLink } from './generated/tokens/onmars/ki-link.js';
import { tokens as onmarsMarkdown } from './generated/tokens/onmars/ki-markdown.js';
import { tokens as onmarsNote } from './generated/tokens/onmars/ki-note.js';
import { KiMarkdown } from './ki-markdown.js';
import { overlayTextRuns } from './overlay-text.js';
import { Theme, useThemeContext } from './theme-context.js';

export function messageMarkdownSource(children: ReactNode): string | undefined {
  const runs = overlayTextRuns(children);
  return runs.every((run) => typeof run === 'string') ? runs.join('') : undefined;
}

function spokenBlock(block: MarkdownBlock): string {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return inlinePlainText(block.tokens);
    case 'code':
      return block.text;
    case 'literal':
      return block.raw;
    case 'blockquote':
    case 'note':
      return block.tokens.map(spokenBlock).join(' ');
    case 'list':
      return block.items.flatMap(({ tokens }) => tokens.map(spokenBlock)).join(' ');
    case 'table':
      return [block.header, ...block.rows].flatMap((row) => row.map(inlinePlainText)).join(' ');
    case 'divider':
      return '';
  }
}

export function messageMarkdownAnnouncement(children: ReactNode): string | undefined {
  const source = messageMarkdownSource(children);
  return source === undefined
    ? undefined
    : parseMarkdown(source, false).map(spokenBlock).join(' ').replace(/\s+/gu, ' ').trim();
}

const defaults = {
  onmars: [onmarsCheckbox, onmarsCode, onmarsDivider, onmarsLink, onmarsMarkdown, onmarsNote],
  material3: [
    materialCheckbox,
    materialCode,
    materialDivider,
    materialLink,
    materialMarkdown,
    materialNote,
  ],
};

export function MessageMarkdown({
  source,
  streaming,
  body,
}: {
  source: string;
  streaming: boolean | undefined;
  body: { color: string; fontFamily: string; fontSize: number; textAlign: 'center' | 'auto' };
}) {
  const context = useThemeContext();
  const { value } = context;
  const { color, ...text } = body;
  const groups = new Map(context.groups);
  const componentTokens = {};
  // Keep the existing Message theme setup valid and preserve authored overrides.
  for (const group of defaults[value.theme]) {
    if (groups.has(group.component)) continue;
    groups.set(group.component, group);
    Object.assign(componentTokens, group.select(value));
  }

  return (
    <Theme.Provider
      value={{
        ...context,
        groups,
        value: {
          ...value,
          tokens: { ...componentTokens, 'ki-markdown-fg': color, ...value.tokens },
          typography: {
            ...value.typography,
            'body-2': { ...value.typography['body-2'], ...text },
          },
        },
      }}
    >
      <View style={{ flexShrink: 1, minWidth: value.tokens['ki-layout-spacing-zero'] }}>
        <KiMarkdown srcText={source} streaming={streaming ?? false} />
      </View>
    </Theme.Provider>
  );
}
