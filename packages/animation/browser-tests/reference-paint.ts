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
