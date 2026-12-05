import { inlinePlainText } from '#kimen-shared/ki-markdown-behavior';
import type { MarkdownBlock } from '#kimen-shared/ki-markdown-behavior';

/** Read the available text before an enhanced native block has loaded. */
export function markdownBlockText(block: MarkdownBlock): string {
  switch (block.type) {
    case 'paragraph':
    case 'heading':
      return inlinePlainText(block.tokens);
    case 'literal':
      return block.raw;
    case 'code':
      return block.text;
    case 'blockquote':
    case 'note':
      return block.tokens.map(markdownBlockText).join('\n');
    case 'list':
      return block.items.map(({ tokens }) => tokens.map(markdownBlockText).join('\n')).join('\n');
    case 'table':
      return [block.header, ...block.rows]
        .map((row) => row.map(inlinePlainText).join(' · '))
        .join('\n');
    case 'divider':
      return '';
  }
}

export function withColumn(column: string | undefined, text: string): string {
  return [column, text].filter(Boolean).join(': ');
}
