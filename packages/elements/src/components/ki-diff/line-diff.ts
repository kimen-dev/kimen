export interface DiffLine {
  text: string;
  before?: number;
  after?: number;
  unresolved?: { before: [number, number]; after: [number, number] };
}

const WORK_LIMIT = 1_000_000;
type Step = -1 | 0 | 1; // Remove, match, add.

function sourceLines(source: string): string[] {
  return source.replaceAll('\r\n', '\n').match(/[^\n]*\n|[^\n]+$/gu) ?? [];
}

// Myers' edit frontier stores the furthest old-line offset reached on each
// diagonal at a given edit distance. Store only that depth's viable diagonals.
function offset(frontier: Int32Array, diagonal: number): number {
  return frontier[(diagonal + frontier.length - 1) / 2] ?? -1;
}

function previousDiagonal(frontier: Int32Array, diagonal: number): number {
  return offset(frontier, diagonal - 1) < offset(frontier, diagonal + 1)
    ? diagonal + 1
    : diagonal - 1;
}

function backtrack(trace: Int32Array[], before: number, after: number): Step[] {
  const steps: Step[] = [];
  for (let depth = trace.length - 1; depth >= 0; depth -= 1) {
    const diagonal = before - after;
    const frontier = trace[depth];
    if (!frontier) break;
    const previous = previousDiagonal(frontier, diagonal);
    const old = offset(frontier, previous);
    const revised = old - previous;
    while (before > old && after > revised) {
      steps.push(0);
      before -= 1;
      after -= 1;
    }
    steps.push(previous > diagonal ? 1 : -1);
    before = old;
    after = revised;
  }
  while (before-- > 0) steps.push(0);
  return steps.reverse();
}

function middleSteps(
  oldLines: string[],
  newLines: string[],
  start: number,
  oldEnd: number,
  newEnd: number,
): Step[] | undefined {
  const oldLength = oldEnd - start;
  const newLength = newEnd - start;
  const trace: Int32Array[] = [];
  let work = WORK_LIMIT;
  for (let depth = 0; ; depth += 1) {
    const frontier = new Int32Array(depth + 1);
    const last = trace.at(-1);
    for (let diagonal = -depth; diagonal <= depth; diagonal += 2) {
      if (--work < 0) return undefined;
      let old = 0;
      if (last) {
        const previous = previousDiagonal(last, diagonal);
        old = offset(last, previous) + Number(previous < diagonal);
      }
      let revised = old - diagonal;
      while (
        old < oldLength &&
        revised < newLength &&
        oldLines[start + old] === newLines[start + revised]
      ) {
        if (--work < 0) return undefined;
        old += 1;
        revised += 1;
      }
      if (old >= oldLength && revised >= newLength) return backtrack(trace, old, revised);
      frontier[(diagonal + depth) / 2] = old;
    }
    trace.push(frontier);
  }
}

/** Compare lines within a work budget, preserving common edges even when the middle is unresolved. */
export function diffLines(oldSource: string, newSource: string): DiffLine[] {
  const oldLines = sourceLines(oldSource);
  const newLines = sourceLines(newSource);
  const result: DiffLine[] = [];
  let before = 0;
  let after = 0;
  let oldEnd = oldLines.length;
  let newEnd = newLines.length;

  const emit = (takeOld: boolean, takeNew: boolean): void => {
    const text = (takeOld ? oldLines[before] : newLines[after])?.replace(/\n$/u, '') ?? '';
    result.push({
      text,
      ...(takeOld ? { before: ++before } : {}),
      ...(takeNew ? { after: ++after } : {}),
    });
  };

  while (before < oldEnd && after < newEnd && oldLines[before] === newLines[after]) {
    emit(true, true);
  }
  while (oldEnd > before && newEnd > after && oldLines[oldEnd - 1] === newLines[newEnd - 1]) {
    oldEnd -= 1;
    newEnd -= 1;
  }

  if (before < oldEnd && after < newEnd) {
    const steps = middleSteps(oldLines, newLines, before, oldEnd, newEnd);
    if (steps) {
      for (const step of steps) emit(step !== 1, step !== -1);
    } else {
      result.push({
        text: '',
        unresolved: { before: [before + 1, oldEnd], after: [after + 1, newEnd] },
      });
      before = oldEnd;
      after = newEnd;
    }
  }

  while (before < oldEnd) emit(true, false);
  while (after < newEnd) emit(false, true);
  while (before < oldLines.length) emit(true, true);
  return result;
}

/** Read one unified file patch, preserving the offsets and validating the hunk lengths. */
export function parsePatch(patch: string): DiffLine[] | undefined {
  const result: DiffLine[] = [];
  let before = 0;
  let after = 0;
  let remainingOld = 0;
  let remainingNew = 0;
  let inHunk = false;
  for (const line of sourceLines(patch).map((text) => text.replace(/\n$/u, ''))) {
    const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: .*)?$/u.exec(line);
    if (header) {
      if (remainingOld || remainingNew) return undefined;
      const oldCount = Number(header[2] ?? 1);
      const newCount = Number(header[4] ?? 1);
      // A zero-count range is anchored after its numbered line. A
      // nonempty range starts at that numbered line.
      const oldStart = Number(header[1]) - Number(oldCount > 0);
      const newStart = Number(header[3]) - Number(newCount > 0);
      if (
        oldStart < before ||
        newStart < after ||
        (!oldCount && !newCount) ||
        ![oldStart, newStart, oldStart + oldCount, newStart + newCount].every(Number.isSafeInteger)
      ) {
        return undefined;
      }
      before = oldStart;
      after = newStart;
      remainingOld = oldCount;
      remainingNew = newCount;
      inHunk = true;
      continue;
    }
    if (line.startsWith('@@')) return undefined;
    if (!inHunk) continue;
    if (line === '\\ No newline at end of file') continue;
    const sign = line[0];
    const takeOld = sign === ' ' || sign === '-';
    const takeNew = sign === ' ' || sign === '+';
    if ((!takeOld && !takeNew) || (takeOld && !remainingOld) || (takeNew && !remainingNew)) {
      return undefined;
    }
    result.push({
      text: line.slice(1),
      ...(takeOld ? { before: ++before } : {}),
      ...(takeNew ? { after: ++after } : {}),
    });
    if (takeOld) remainingOld -= 1;
    if (takeNew) remainingNew -= 1;
  }
  return inHunk && !remainingOld && !remainingNew ? result : undefined;
}

export function splitRows(
  lines: readonly DiffLine[],
): [DiffLine | undefined, DiffLine | undefined][] {
  const rows: [DiffLine | undefined, DiffLine | undefined][] = [];
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];
  const flush = (): void => {
    for (let index = 0; index < Math.max(removed.length, added.length); index += 1) {
      rows.push([removed[index], added[index]]);
    }
    removed = [];
    added = [];
  };
  for (const line of lines) {
    if (line.before === undefined) added.push(line);
    else if (line.after === undefined) removed.push(line);
    else {
      flush();
      rows.push([line, line]);
    }
  }
  flush();
  return rows;
}
