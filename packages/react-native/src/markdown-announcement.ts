import { inlinePlainText, parseMarkdown } from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownBlock } from '#kimen-shared/ki-markdown-behavior';
import { markdownSource } from '#kimen-shared/ki-markdown-routing';

import { plainText } from './ai-content.js';
import { resolveKiMarkdownProps } from './generated/ki-markdown.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';

export function nativeMarkdownBlocks({
  children,
  srcText,
  streaming,
}: KiMarkdownProps): MarkdownBlock[] {
  return parseMarkdown(markdownSource(srcText, plainText(children)), streaming === true);
}

export function markdownAnnouncement(props: KiMarkdownProps): string {
  const resolved = resolveKiMarkdownProps(props);
  const { taskCheckedLabel, taskUncheckedLabel } = resolved;
  function speak(blocks: MarkdownBlock[]): string {
    return blocks
      .map((block) => {
        if ('items' in block)
          return block.items
            .map(
              ({ checked, tokens }) =>
                `${checked === undefined ? '' : `${checked ? taskCheckedLabel : taskUncheckedLabel}. `}${speak(tokens)}`,
            )
            .join(' ');
        if ('header' in block)
          return [block.header, ...block.rows].flat().map(inlinePlainText).join(' ');
        if ('tokens' in block) {
          return block.type === 'paragraph' || block.type === 'heading'
            ? inlinePlainText(block.tokens)
            : speak(block.tokens);
        }
        return 'text' in block ? block.text : 'raw' in block ? block.raw : '';
      })
      .join(' ');
  }

  return speak(nativeMarkdownBlocks(resolved)).replace(/\s+/gu, ' ').trim();
}
