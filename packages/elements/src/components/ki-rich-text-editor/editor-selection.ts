import { caret, type Point, type Span } from './editor-model';

const blockSelector = 'p,h1,h2,h3,h4,h5,h6,blockquote,li,div';

function selectionFor(surface: HTMLElement): Selection | null {
  const root = surface.getRootNode() as ShadowRoot & { getSelection?(): Selection | null };
  return root.getSelection?.() ?? surface.ownerDocument.getSelection();
}

function leaves(block: Node): Node[] {
  const document = block.ownerDocument;
  if (!document) return [];
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (node) =>
      node.nodeType === 3 || node.nodeName === 'BR'
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP,
  });
  const result: Node[] = [];
  while (walker.nextNode()) result.push(walker.currentNode);
  return result;
}

function leafLength(node: Node): number {
  return node instanceof HTMLBRElement
    ? Number(!node.hasAttribute('data-editor-caret'))
    : (node.textContent?.length ?? 0);
}

function offsetAt(block: HTMLElement, node: Node, offset: number): number {
  if (block.childNodes.length === 1 && block.firstChild?.nodeName === 'BR') return 0;
  const range = block.ownerDocument.createRange();
  range.setStart(block, 0);
  range.setEnd(node, offset);
  return leaves(range.cloneContents()).reduce((size, leaf) => size + leafLength(leaf), 0);
}

function blockElements(surface: HTMLElement): HTMLElement[] {
  return Array.from(surface.querySelectorAll<HTMLElement>(blockSelector)).filter(
    (block) =>
      !block.parentElement?.closest(blockSelector) ||
      block.parentElement.closest(blockSelector) === surface,
  );
}

function pointAt(
  surface: HTMLElement,
  blocks: readonly HTMLElement[],
  node: Node,
  offset: number,
): Point | undefined {
  if (!surface.contains(node)) return undefined;
  const from = node.nodeType === 1 ? (node as Element) : node.parentElement;
  const block = blocks.findIndex((candidate) => from && candidate.contains(from));
  const item = blocks[block];
  if (item) {
    const forward = node.nodeType === 3 ? offset === 0 : offset < node.childNodes.length;
    return {
      block,
      offset: offsetAt(item, node, offset),
      affinity: forward ? 'forward' : undefined,
    };
  }
  // Native selections can end at a boundary of the editing host or a list.
  const range = surface.ownerDocument.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  for (const [index, item] of blocks.entries()) {
    if (range.comparePoint(item, 0) >= 0) return { block: index, offset: 0, affinity: 'forward' };
  }
  const last = blocks.at(-1);
  return last
    ? { block: blocks.length - 1, offset: offsetAt(last, last, last.childNodes.length) }
    : undefined;
}

export function readSelection(surface: HTMLElement): Span | undefined {
  const blocks = blockElements(surface);
  const root = surface.getRootNode();
  const documentSelection = surface.ownerDocument.getSelection() as unknown as {
    getComposedRanges?(options: { shadowRoots: ShadowRoot[] }): StaticRange[];
    direction?: string;
  } | null;
  // The legacy shadow selection can normalize a caret to the preceding text node.
  const range =
    root instanceof ShadowRoot
      ? documentSelection?.getComposedRanges?.({ shadowRoots: [root] })[0]
      : undefined;
  if (range) {
    const start = pointAt(surface, blocks, range.startContainer, range.startOffset);
    const end = pointAt(surface, blocks, range.endContainer, range.endOffset);
    if (start && end) {
      return documentSelection?.direction === 'backward'
        ? { anchor: end, focus: start }
        : { anchor: start, focus: end };
    }
  }
  const selection = selectionFor(surface);
  if (!selection?.anchorNode || !selection.focusNode) return undefined;
  const anchor = pointAt(surface, blocks, selection.anchorNode, selection.anchorOffset);
  const focus = pointAt(surface, blocks, selection.focusNode, selection.focusOffset);
  return anchor && focus ? { anchor, focus } : undefined;
}

function positionIn(block: HTMLElement, point: Point): [Node, number] {
  let { offset } = point;
  const nodes = leaves(block);
  for (const [index, leaf] of nodes.entries()) {
    const length = leafLength(leaf);
    if (
      leaf.nodeName !== 'BR' &&
      (offset < length || (offset === length && (!point.affinity || index === nodes.length - 1)))
    )
      return [leaf, Math.max(0, offset)];
    if (leaf.nodeName === 'BR' && offset === 0 && leaf.parentNode) {
      return [leaf.parentNode, Array.from(leaf.parentNode.childNodes).indexOf(leaf as ChildNode)];
    }
    offset -= length;
  }
  return [block, block.childNodes.length];
}

export function writeSelection(surface: HTMLElement, span: Span): void {
  const blocks = blockElements(surface);
  const first = blocks[span.anchor.block] ?? blocks.at(-1);
  const last = blocks[span.focus.block] ?? blocks.at(-1);
  if (!first || !last) return;
  const anchor = positionIn(first, span.anchor);
  const focus = positionIn(last, span.focus);
  selectionFor(surface)?.setBaseAndExtent(...anchor, ...focus);
}

export function endSelection(surface: HTMLElement): Span {
  const blocks = blockElements(surface);
  const last = blocks.at(-1);
  return caret(
    last
      ? { block: blocks.length - 1, offset: offsetAt(last, last, last.childNodes.length) }
      : { block: 0, offset: 0 },
  );
}
