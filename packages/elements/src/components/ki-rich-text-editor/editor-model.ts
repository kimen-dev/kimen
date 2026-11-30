export type BlockKind = 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'ul' | 'ol' | 'blockquote';
export type Mark = 'bold' | 'italic' | 'code';
export type Marks = Partial<Record<Mark, true | undefined>> & { href?: string | undefined };

export interface Run extends Marks {
  readonly text: string;
}

export interface Block {
  readonly kind: BlockKind;
  readonly runs: readonly Run[];
}

export interface Point {
  readonly block: number;
  readonly offset: number;
  readonly affinity?: 'forward' | undefined;
}

export interface Span {
  readonly anchor: Point;
  readonly focus: Point;
}

export interface Snapshot {
  readonly blocks: readonly Block[];
  readonly selection: Span;
}

export const emptyBlock: Block = { kind: 'p', runs: [] };
export const startPoint: Point = { block: 0, offset: 0 };
export const caret = (point: Point): Span => ({ anchor: point, focus: point });

export function samePoint(a: Point, b: Point): boolean {
  return a.block === b.block && a.offset === b.offset;
}

export function ends({ anchor, focus }: Span): [Point, Point] {
  return anchor.block < focus.block ||
    (anchor.block === focus.block && anchor.offset <= focus.offset)
    ? [anchor, focus]
    : [focus, anchor];
}

export function blockLength(block: Block): number {
  return block.runs.reduce((length, run) => length + run.text.length, 0);
}

export function documentText(blocks: readonly Block[]): string {
  return blocks.map((block) => block.runs.map((run) => run.text).join('')).join('\n');
}

export function appendRun(runs: Run[], run: Run): void {
  if (!run.text) return;
  const last = runs.at(-1);
  if (
    last &&
    last.bold === run.bold &&
    last.italic === run.italic &&
    last.code === run.code &&
    last.href === run.href
  ) {
    runs[runs.length - 1] = { ...last, text: last.text + run.text };
  } else {
    runs.push(run);
  }
}

function sliceRuns(runs: readonly Run[], start: number, end = Infinity): Run[] {
  const result: Run[] = [];
  let offset = 0;
  for (const run of runs) {
    appendRun(result, {
      ...run,
      text: run.text.slice(Math.max(start - offset, 0), Math.max(end - offset, 0)),
    });
    offset += run.text.length;
    if (offset >= end) break;
  }
  return result;
}

export function replaceSelection(
  blocks: readonly Block[],
  selection: Span,
  insert: readonly Block[],
  keepStyle = false,
): Snapshot {
  const [start, end] = ends(selection);
  const first = blocks[start.block] ?? emptyBlock;
  const last = blocks[end.block] ?? emptyBlock;
  const before = sliceRuns(first.runs, 0, start.offset);
  const after = sliceRuns(last.runs, end.offset);
  const added = insert.length ? [...insert] : [emptyBlock];
  if (!keepStyle && added.some((block) => block.kind !== 'p')) {
    if (before.length) added.unshift({ kind: first.kind, runs: before });
    const tail = added.at(-1) ?? emptyBlock;
    const point = { block: start.block + added.length - 1, offset: blockLength(tail) };
    if (after.length) added.push({ kind: last.kind, runs: after });
    return {
      blocks: [...blocks.slice(0, start.block), ...added, ...blocks.slice(end.block + 1)],
      selection: caret(point),
    };
  }
  const head = added[0] ?? emptyBlock;
  added[0] = {
    kind: keepStyle || before.length ? first.kind : head.kind,
    runs: [...before, ...head.runs],
  };
  const lastIndex = added.length - 1;
  const tail = added[lastIndex] ?? emptyBlock;
  const point = { block: start.block + lastIndex, offset: blockLength(tail) };
  added[lastIndex] = { ...tail, runs: [...tail.runs, ...after] };
  return {
    blocks: [...blocks.slice(0, start.block), ...added, ...blocks.slice(end.block + 1)],
    selection: caret(point),
  };
}

export function selectedRuns(blocks: readonly Block[], selection: Span): Run[] {
  const [start, end] = ends(selection);
  return blocks
    .slice(start.block, end.block + 1)
    .flatMap(({ runs }, index) =>
      sliceRuns(
        runs,
        index === 0 ? start.offset : 0,
        start.block + index === end.block ? end.offset : Infinity,
      ),
    );
}

function runIndexAt(runs: readonly Run[], point: Point): number {
  let offset = point.offset;
  return runs.findIndex((run, index) => {
    offset -= run.text.length;
    return offset < 0 || (offset === 0 && (!point.affinity || index === runs.length - 1));
  });
}

export function runAt(blocks: readonly Block[], point: Point): Run | undefined {
  const runs = blocks[point.block]?.runs ?? [];
  return runs[runIndexAt(runs, point)];
}

export function markSelection<K extends keyof Marks>(
  blocks: readonly Block[],
  selection: Span,
  mark: K,
  value: Marks[K],
): Block[] {
  const [start, end] = ends(selection);
  return blocks.map((block, index) => {
    if (index < start.block || index > end.block) return block;
    const from = index === start.block ? start.offset : 0;
    const to = index === end.block ? end.offset : blockLength(block);
    const runs = sliceRuns(block.runs, 0, from);
    for (const run of sliceRuns(block.runs, from, to)) {
      appendRun(runs, { ...run, [mark]: value || undefined });
    }
    for (const run of sliceRuns(block.runs, to)) appendRun(runs, run);
    return { ...block, runs };
  });
}

export function changeBlockKind(
  blocks: readonly Block[],
  selection: Span,
  kind: BlockKind,
): Block[] {
  const [start, end] = ends(selection);
  const last = end.block > start.block && end.offset === 0 ? end.block - 1 : end.block;
  const next = blocks.slice(start.block, last + 1).every((block) => block.kind === kind)
    ? 'p'
    : kind;
  return blocks.map((block, index) =>
    index >= start.block && index <= last ? { ...block, kind: next } : block,
  );
}

export function splitBlock(blocks: readonly Block[], selection: Span): Snapshot {
  const [start, end] = ends(selection);
  const block = blocks[start.block] ?? emptyBlock;
  const list = block.kind === 'ul' || block.kind === 'ol';
  if ((list || block.kind === 'blockquote') && samePoint(start, end) && !blockLength(block)) {
    return { blocks: changeBlockKind(blocks, selection, 'p'), selection };
  }
  return replaceSelection(
    blocks,
    selection,
    [emptyBlock, { ...emptyBlock, kind: list || block.kind === 'blockquote' ? block.kind : 'p' }],
    true,
  );
}

export function linkSpan(blocks: readonly Block[], selection: Span): Span {
  if (!samePoint(selection.anchor, selection.focus)) return selection;
  const { block } = selection.anchor;
  const runs = blocks[block]?.runs ?? [];
  const index = runIndexAt(runs, selection.anchor);
  const href = runs[index]?.href;
  if (!href) return selection;
  let first = index;
  let last = index;
  while (runs[first - 1]?.href === href) first--;
  while (runs[last + 1]?.href === href) last++;
  const length = (total: number, run: Run) => total + run.text.length;
  const start = runs.slice(0, first).reduce(length, 0);
  const end = runs.slice(first, last + 1).reduce(length, start);
  return { anchor: { block, offset: start, affinity: 'forward' }, focus: { block, offset: end } };
}

export class EditorHistory {
  private past: Snapshot[] = [];
  private future: Snapshot[] = [];
  private group: { kind: string; point: Point; time: number } | undefined;

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  record(before: Snapshot, after?: Span, kind?: string): void {
    const group = this.group;
    const time = Date.now();
    if (
      !kind ||
      group?.kind !== kind ||
      time - group.time > 750 ||
      !samePoint(before.selection.anchor, before.selection.focus) ||
      !samePoint(before.selection.focus, group.point)
    ) {
      this.past.push(before);
      if (this.past.length > 100) this.past.shift();
    }
    this.group = after && kind ? { kind, point: after.focus, time } : undefined;
    this.future = [];
  }

  endGroup(): void {
    this.group = undefined;
  }

  undo(current: Snapshot): Snapshot | undefined {
    const previous = this.past.pop();
    if (previous) this.future.push(current);
    this.endGroup();
    return previous;
  }

  redo(current: Snapshot): Snapshot | undefined {
    const next = this.future.pop();
    if (next) this.past.push(current);
    this.endGroup();
    return next;
  }
}
