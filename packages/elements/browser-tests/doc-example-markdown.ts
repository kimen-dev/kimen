import { fromMarkdown } from 'mdast-util-from-markdown';

interface ExampleCodeBlock {
  lang: string;
  meta: string;
  value: string;
}

interface MarkdownNode {
  type: string;
  children?: readonly MarkdownNode[];
  lang?: string | null | undefined;
  meta?: string | null | undefined;
  value?: string;
}

function codeNodes(node: MarkdownNode): ExampleCodeBlock[] {
  if (node.type === 'code' && node.value !== undefined) {
    return [{ lang: node.lang ?? '', meta: node.meta ?? '', value: node.value }];
  }
  return node.children?.flatMap(codeNodes) ?? [];
}

export function exampleCodeBlocks(markdown: string): ExampleCodeBlock[] {
  return codeNodes(fromMarkdown(markdown));
}

/** Live Demo markup is also the code viewers copy. */
export function liveDemoMarkup(markdown: string): string[] {
  return [...markdown.matchAll(/<Demo\b[^`]*?code=\{`([^`]+)`\}/gu)].map((match) => match[1] ?? '');
}
