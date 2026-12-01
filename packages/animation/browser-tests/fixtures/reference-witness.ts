export interface PaintSnapshot {
  readonly part: string;
  readonly kind: string;
  readonly text?: string;
  readonly geometry: Readonly<Record<string, string>>;
  readonly effects: readonly {
    opacity: number;
    clip?: { shapes: readonly { kind: string; geometry: Readonly<Record<string, string>> }[] };
  }[];
  readonly transform: readonly number[];
  readonly paint: Readonly<Record<string, string>>;
}

function visible(shape: PaintSnapshot): boolean {
  const { effects, geometry, paint } = shape;
  if (paint['visibility'] === 'hidden' || paint['visibility'] === 'collapse') return false;
  if (
    effects.some(
      ({ opacity, clip }) =>
        opacity <= 0.01 ||
        clip?.shapes.some(
          (entry) => entry.kind === 'rect' && Number(entry.geometry['width']) === 0,
        ),
    )
  )
    return false;
  if (
    shape.kind === 'rect' &&
    (Number(geometry['width']) === 0 || !shape.transform[0] || !shape.transform[3])
  )
    return false;
  const hasFill = paint['fill'] !== 'none' && Number(paint['fill-opacity']) > 0;
  const drawn =
    geometry['pathLength'] !== '1' || Number.parseFloat(paint['stroke-dashoffset'] ?? '0') < 1;
  const hasStroke =
    drawn &&
    paint['stroke'] !== 'none' &&
    Number(paint['stroke-opacity']) > 0 &&
    Number.parseFloat(paint['stroke-width'] ?? '0') > 0;
  return hasFill || hasStroke;
}

export function witness(
  records: readonly PaintSnapshot[],
  part: string,
  kind: string,
  dashed = false,
): PaintSnapshot | undefined {
  return records.find(
    (record) =>
      record.part === part &&
      record.kind === kind &&
      (!dashed || record.paint['stroke-dasharray'] !== 'none') &&
      visible(record),
  );
}
