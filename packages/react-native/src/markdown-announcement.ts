import { inlinePlainText, parseMarkdown } from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownBlock } from '#kimen-shared/ki-markdown-behavior';
import { markdownSource } from '#kimen-shared/ki-markdown-routing';

import { plainText } from './ai-content.js';
import { resolveKiMarkdownProps } from './generated/ki-markdown.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';

export function markdownAnnouncement(props: KiMarkdownProps): string {
  const { children, srcText, streaming, taskCheckedLabel, taskUncheckedLabel } =
    resolveKiMarkdownProps(props);
  return spokenMarkdown(
    parseMarkdown(markdownSource(srcText, plainText(children)), streaming),
    taskCheckedLabel,
    taskUncheckedLabel,
  );
}

export function spokenMarkdown(
  blocks: readonly MarkdownBlock[],
  taskCheckedLabel: string,
  taskUncheckedLabel: string,
): string {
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
        return block.items
          .map(({ checked, tokens }) => {
            const item = tokens.map(spokenBlock).join(' ');
            if (checked === undefined) return item;
            const state = checked ? taskCheckedLabel : taskUncheckedLabel;
            return `${state}. ${item}`;
          })
          .join(' ');
      case 'table':
        return [block.header, ...block.rows].flatMap((row) => row.map(inlinePlainText)).join(' ');
      case 'divider':
        return '';
    }
  }

  return blocks.map(spokenBlock).join(' ').replace(/\s+/gu, ' ').trim();
}
