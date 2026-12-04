import { decodeMarkdownText, type MarkdownBlock } from './ki-markdown.behavior';

export function markdownSource(explicit: string | undefined, authoredText: string): string {
  return explicit ?? authoredText;
}

export function markdownCodeContent(block: Extract<MarkdownBlock, { type: 'code' }>): {
  language: string;
  text: string;
} {
  return { language: decodeMarkdownText(block.lang), text: block.text };
}
