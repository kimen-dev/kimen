export type Point = readonly [number, number];

export function extent(values: Iterable<number>, zero = false): Point {
  let min = zero ? 0 : Infinity;
  let max = zero ? 0 : -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return min <= max ? [min, max] : [0, 0];
}

export function linear([min, max]: Point, [start, end]: Point): (value: number) => number {
  const difference = max - min;
  if (difference === 0) return () => (start + end) / 2;
  const magnitude = Number.isFinite(difference) ? 1 : Math.max(Math.abs(min), Math.abs(max));
  const low = min / magnitude;
  const span = max / magnitude - low;
  return (value) => start + ((value / magnitude - low) / span) * (end - start);
}

export function ticks([min, max]: Point, count = 4): number[] {
  if (min === max) {
    if (min === 0) return [0, 1];
    const delta = Math.abs(min) * 0.1;
    return min > 0 ? [delta ? min - delta : 0, min] : [min, delta ? min + delta : 0];
  }
  const span = max - min;
  const raw = Number.isFinite(span) ? span / count : max / count - min / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((factor) => raw <= factor * magnitude) ?? 10) * magnitude;
  if (!Number.isFinite(step) || step === 0) return [min, max];
  const first = Math.floor(min / step);
  const last = Math.ceil(max / step);
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return [min, max];
  const precision = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  const values = Array.from({ length: last - first + 1 }, (_, index) => {
    const value = (first + index) * step;
    return precision <= 100 && Math.abs(value) < 1e21 ? Number(value.toFixed(precision)) : value;
  });
  const result = [...new Set(values.filter(Number.isFinite))];
  if (result.length < 2) return [min, max];
  if ((result[0] ?? min) > min) result.unshift(min);
  if ((result.at(-1) ?? max) < max) result.push(max);
  return result;
}

export function magnitudeOf(values: Iterable<number>): number {
  let magnitude = 0;
  for (const value of values) magnitude = Math.max(magnitude, Math.abs(value));
  return magnitude;
}

export function stack(values: readonly number[], divisor = 1): { start: number; end: number }[] {
  const segments = stackSegments(values, divisor);
  return segments.some(({ end }) => !Number.isFinite(end))
    ? stackSegments(values, magnitudeOf(values))
    : segments;
}

export function stackSegments(
  values: readonly number[],
  divisor: number,
): { start: number; end: number }[] {
  let positive = 0;
  let negative = 0;
  return values.map((value) => {
    const start = value < 0 ? negative : positive;
    const end = start + value / divisor;
    if (value < 0) negative = end;
    else positive = end;
    return { start, end };
  });
}

export function nextIndex(
  key: string,
  index: number,
  length: number,
  rtl: boolean,
): number | undefined {
  if (key === 'Escape') return -1;
  if (!length) return undefined;
  if (key === 'Home') return 0;
  if (key === 'End') return length - 1;
  if (key === 'ArrowDown' || key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
    return Math.min(length - 1, index + 1);
  }
  if (key === 'ArrowUp' || key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
    return Math.max(0, index - 1);
  }
  return undefined;
}

export function linePath(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('');
}
