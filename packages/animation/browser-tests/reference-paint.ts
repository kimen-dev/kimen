export interface PaintRecord {
  part: string;
  kind: string;
  geometry: Record<string, string>;
  effects: { opacity: number }[];
  transform: number[];
  paint: Record<string, string>;
}

/** Canonicalize separators and numeric spelling while keeping SVG command case. */
export function pathCommands(path: string | undefined): readonly (string | number)[] {
  return (path?.match(/[a-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[+-]?\d+)?/giu) ?? []).map((token) =>
    /^[a-z]$/iu.test(token) ? token : Number(token),
  );
}

/** Capture the revealed fraction of a path drawn against its normalized length. */
export function drawFraction({ geometry, paint }: PaintRecord): number {
  const offset = Number.parseFloat(paint['stroke-dashoffset'] ?? '');
  const length = Number(geometry['pathLength']);
  const dash = (paint['stroke-dasharray'] ?? '').split(/[,\s]+/u).map(Number.parseFloat);
  return geometry['d'] && length === 1 && dash.length === 2 && dash.every((value) => value === 1)
    ? 1 - offset
    : Number.NaN;
}

export interface Paint {
  readonly part: string;
  readonly kind: string;
  readonly effects: readonly { readonly opacity: number }[];
  readonly geometry: Readonly<Record<string, string>>;
  readonly paint: Readonly<Record<string, string>>;
  readonly transform: readonly (string | number)[];
  readonly text?: string;
}

export function visible(record: Paint): boolean {
  if (record.kind === 'rect') {
    const { width, height } = record.geometry;
    const [a, b, c, d] = record.transform;
    if (Number(width) === 0 || Number(height) === 0) return false;
    if (
      typeof a === 'number' &&
      typeof b === 'number' &&
      typeof c === 'number' &&
      typeof d === 'number' &&
      a * d - b * c === 0
    )
      return false;
  }
  return (
    record.paint['visibility'] !== 'hidden' &&
    record.paint['visibility'] !== 'collapse' &&
    !record.effects.some(({ opacity }) => opacity < 0.05) &&
    Number(record.paint['stroke-opacity'] ?? 1) >= 0.05 &&
    !(
      record.geometry['pathLength'] === '1' &&
      Number.parseFloat(record.paint['stroke-dashoffset'] ?? '') >= 1
    )
  );
}
