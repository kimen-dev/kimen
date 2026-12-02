import { expect } from 'vitest';

export interface Paint {
  readonly part: string;
  readonly kind: string;
  readonly geometry: Readonly<Record<string, string>>;
  readonly effects: readonly { readonly opacity: number; readonly clip?: unknown }[];
  readonly transform: readonly number[];
  readonly paint: Readonly<Record<string, string>>;
  readonly text?: string;
  readonly marker?: unknown;
}

const aliases: Record<string, string> = {
  A: 'a-outline',
  B: 'b-outline',
  lensA: 'lens',
  tA: 'ta',
  tB: 'tb',
  'co-l': 'co-line',
};
export const referencePart = (name: string): string => aliases[name] ?? name.toLowerCase();

export function comparePaintOrder(actual: readonly Paint[], reference: readonly Paint[]): void {
  expect(actual.map(({ part, kind }) => [part, kind])).toEqual(
    reference.map(({ part, kind }) => [referencePart(part), kind]),
  );
}

export function paintOpacity(item: Paint): number {
  const undrawn =
    item.kind === 'path' &&
    item.marker === undefined &&
    item.paint['fill'] === 'none' &&
    item.geometry['pathLength'] === '1' &&
    Number.parseFloat(item.paint['stroke-dashoffset'] ?? '0') >= 0.999;
  if (undrawn) return 0;
  const strokeOpacity =
    item.kind === 'path' && item.paint['fill'] === 'none'
      ? Number(item.paint['stroke-opacity'] ?? '1')
      : 1;
  return item.effects.reduce((opacity, effect) => opacity * effect.opacity, strokeOpacity);
}

export function comparePaintOpacity(item: Paint, expected: number): void {
  expect(paintOpacity(item), `${item.part} opacity`).toBeCloseTo(expected, 3);
}

export function compareRankingWidth(
  actual: number,
  width: number,
  scale: number,
  label: string,
): void {
  // The recorder rounds the captured transform scale to the nearest thousandth.
  expect(Math.abs(actual - width * scale), label).toBeLessThanOrEqual(width * 0.0005 + 0.001);
}
