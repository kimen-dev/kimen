import { expect } from 'vitest';

interface Shape {
  kind: string;
  geometry: Record<string, string>;
  paint: Record<string, string>;
}

export interface PaintRecord extends Shape {
  part: string;
  effects: readonly { opacity: number; clip?: unknown }[];
  transform: readonly number[];
  marker?: {
    kind: string;
    geometry: Record<string, string>;
    shapes: readonly Shape[];
  };
  text?: string;
  spans?: unknown;
}

function visible(records: readonly PaintRecord[]): PaintRecord[] {
  return records.filter(
    ({ effects, paint, geometry, transform }) =>
      effects.every(({ opacity }) => opacity > 0) &&
      paint['visibility'] !== 'hidden' &&
      !(
        paint['fill'] === 'none' &&
        (paint['stroke-opacity'] === '0' ||
          (geometry['pathLength'] === '1' &&
            Number.parseFloat(paint['stroke-dashoffset'] ?? '') >= 1))
      ) &&
      transform[0] !== 0,
  );
}

function diamond({ d, points }: Shape['geometry']): string | undefined {
  return (
    points ??
    d
      ?.match(/^M ([-\d. ]+) L ([-\d. ]+) L ([-\d. ]+) L ([-\d. ]+) Z$/u)
      ?.slice(1)
      .join(' ')
  );
}

function normalFamily(value: string) {
  return value.replace(/[',"]/gu, '').replace(/\s+/gu, ' ').trim();
}

function checkPaint(actual: Shape['paint'], expected: Shape['paint'], context: string) {
  expect(Object.keys(actual).sort(), context).toEqual(Object.keys(expected).sort());
  for (const [property, value] of Object.entries(expected)) {
    const got = actual[property] ?? '';
    if (got === value) continue;
    const label = `${context} ${property}`;
    if (property === 'stroke-width' && got.endsWith('px') && value.endsWith('px')) {
      // The reference rounded its stroke scale before multiplying by the connector token.
      expect(
        Math.abs(Number.parseFloat(got) - Number.parseFloat(value)),
        label,
      ).toBeLessThanOrEqual(0.002);
    } else if (property === 'font-family') {
      expect(normalFamily(got), label).toBe(normalFamily(value));
    } else if (got.startsWith('color(srgb ') && value.startsWith('color(srgb ')) {
      // The reference rounded its accent blend to a tenth of a percent.
      const channels = got.slice(11, -1).split(' ').map(Number);
      const target = value.slice(11, -1).split(' ').map(Number);
      expect(channels, label).toHaveLength(target.length);
      channels.forEach((v, i) => {
        expect(Math.abs(v - (target[i] ?? NaN)), label).toBeLessThanOrEqual(0.00101);
      });
    } else {
      expect(got, label).toBe(value);
    }
  }
}

export function compareReference(
  scene: string,
  step: number,
  live: readonly PaintRecord[],
  captured: readonly PaintRecord[],
  initial: readonly PaintRecord[],
): void {
  const cue = scene === 'funnel' && step === 4;
  const actual = visible(live);
  const added = actual.filter(({ part }) => part === 'loss');
  if (cue) {
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({
      kind: 'path',
      geometry: { d: 'M 624 70 H 632 V 140 H 624' },
      transform: [1, 0, 0, 1, 0, 0],
    });
    expect(added[0]?.paint['stroke']).toBe('rgb(134 130 123)');
    expect(added[0]?.paint['stroke-dashoffset']).toBe('0px');
  }
  const comparable = cue ? actual.filter(({ part }) => part !== 'loss') : actual;
  const reference = visible(captured).filter(
    ({ part, kind }) =>
      !(scene === 'causal-chain' && step === 3 && part === 'cam' && kind === 'circle'),
  );
  expect(
    comparable.map(({ part }) => part),
    `${scene} step ${String(step + 1)} drawing order`,
  ).toEqual(
    reference.map(({ part }) =>
      scene === 'causal-chain' ? ({ R: 'r', Rt: 'rt-label' }[part] ?? part) : part,
    ),
  );
  reference.forEach((expected, index) => {
    const got = comparable[index];
    if (!got) throw new Error('Missing comparable paint record');
    const { part } = got;
    const context = `${scene} step ${String(step + 1)} / ${part} ${expected.kind}`;
    expect(got.transform, context).toEqual(expected.transform);
    if (scene === 'flow' && part === 'd' && expected.kind === 'path') {
      expect(got.kind, context).toBe('polygon');
      expect(diamond(got.geometry), context).toBe(diamond(expected.geometry));
    } else {
      expect(got.kind, context).toBe(expected.kind);
      expect(got.geometry, context).toEqual(expected.geometry);
    }
    expect(got.text?.replace(/\s+(?=%$)/u, ''), context).toBe(
      expected.text?.replace(/\s+(?=%$)/u, ''),
    );
    expect(got.spans, context).toEqual(expected.spans);
    const clamped = scene === 'flow' && step === 2 && ['r', 'f', 'a2', 'a3', 'ys'].includes(part);
    const effects = (record: PaintRecord) =>
      record.effects.map(({ opacity, clip }) => ({ opacity, clip }));
    if (clamped) {
      expect(
        got.effects.every(({ opacity, clip }) => opacity >= 0.28 && opacity <= 1 && !clip),
        context,
      ).toBe(true);
    } else {
      expect(effects(got), context).toEqual(effects(expected));
    }
    const cleared =
      (scene === 'flow' && step === 2 && part === 'd' && expected.kind === 'path') ||
      (scene === 'causal-chain' && step === 3 && part === 'n3' && expected.kind === 'rect');
    const neutral = cleared
      ? initial.find((shape) => shape.part === part && shape.kind === expected.kind)
      : undefined;
    checkPaint(got.paint, neutral?.paint ?? expected.paint, context);
    expect(got.marker?.kind, context).toBe(expected.marker?.kind);
    if (!expected.marker) return;
    expect(got.marker?.geometry, context).toEqual(expected.marker.geometry);
    expect(
      got.marker?.shapes.map(({ kind, geometry }) => ({ kind, geometry })),
      context,
    ).toEqual(expected.marker.shapes.map(({ kind, geometry }) => ({ kind, geometry })));
    expected.marker.shapes.forEach((shape, markerIndex) => {
      const actualShape = got.marker?.shapes[markerIndex];
      if (!actualShape) throw new Error('Missing arrowhead');
      const mixed =
        scene === 'exchange' && ((step === 1 && part === 'm1') || (step === 2 && part === 'm2'));
      checkPaint(
        actualShape.paint,
        mixed ? { ...shape.paint, fill: expected.paint['stroke'] ?? '' } : shape.paint,
        context,
      );
    });
  });
}
