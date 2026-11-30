export interface DiffLine {
  text: string;
  before?: number;
  after?: number;
}

const CELL_LIMIT = 1_000_000;

function sourceLines(source: string): string[] {
  return source.replaceAll('\r\n', '\n').match(/[^\n]*\n|[^\n]+$/gu) ?? [];
}

/** A bounded longest common subsequence diff. Preserve common edges for large edits. */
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

  const oldMiddle = oldEnd - before;
  const newMiddle = newEnd - after;
  const stride = newMiddle + 1;
  if (oldMiddle && newMiddle && (oldMiddle + 1) * stride <= CELL_LIMIT) {
    const table = new Uint32Array((oldMiddle + 1) * stride);
    for (let row = oldMiddle - 1; row >= 0; row -= 1) {
      for (let column = newMiddle - 1; column >= 0; column -= 1) {
        const index = row * stride + column;
        table[index] =
          oldLines[before + row] === newLines[after + column]
            ? 1 + (table[index + stride + 1] ?? 0)
            : Math.max(table[index + stride] ?? 0, table[index + 1] ?? 0);
      }
    }
    const startOld = before;
    const startNew = after;
    while (before < oldEnd && after < newEnd) {
      const index = (before - startOld) * stride + after - startNew;
      if (oldLines[before] === newLines[after]) emit(true, true);
      else if ((table[index + stride] ?? 0) >= (table[index + 1] ?? 0)) emit(true, false);
      else emit(false, true);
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
      const oldStart = Number(header[1]);
      const newStart = Number(header[3]);
      if (inHunk && (oldStart < before - 1 || newStart < after - 1)) return undefined;
      before = oldStart;
      after = newStart;
      remainingOld = Number(header[2] ?? 1);
      remainingNew = Number(header[4] ?? 1);
      if (
        ![before, after, before + remainingOld, after + remainingNew].every(Number.isSafeInteger)
      ) {
        return undefined;
      }
      inHunk = true;
      continue;
    }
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
      ...(takeOld ? { before: before++ } : {}),
      ...(takeNew ? { after: after++ } : {}),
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
