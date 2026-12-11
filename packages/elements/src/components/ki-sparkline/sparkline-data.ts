export function sparklineValues(input: readonly number[] | string | undefined): number[] {
  return typeof input === 'string'
    ? input
        .split(',')
        .map((part) => (part.trim() === '' ? NaN : Number(part)))
        .filter(Number.isFinite)
    : (input ?? []).filter(Number.isFinite);
}

export function sparklinePath(
  values: number[],
  width: number,
  height: number,
  rtl: boolean,
): { line: string; area: string; end: [number, number] } {
  const max = values.reduce((high, value) => Math.max(high, value), -Infinity);
  const min = values.reduce((low, value) => Math.min(low, value), Infinity);
  const normalizer = Math.max(Math.abs(min), Math.abs(max)) || 1;
  const span = max / normalizer - min / normalizer;
  const inset = Math.min(3, height / 2, width / 2);
  const base = height - inset;
  let end: [number, number] = [0, 0];
  const line = values
    .map((value, index) => {
      const position = index / (values.length - 1);
      const x = inset + (rtl ? 1 - position : position) * (width - inset * 2);
      const y = span
        ? base - ((value / normalizer - min / normalizer) / span) * (height - inset * 2)
        : height / 2;
      end = [x, y];
      return `${index ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join('');
  return {
    line,
    end,
    area: `${line}L${String(end[0])},${String(base)}L${String(rtl ? width - inset : inset)},${String(base)}Z`,
  };
}

export interface SparklineBar {
  /** Distance from the block start edge as a fraction of the block size. */
  start: number;
  /** Length of the bar as a fraction of the block size. */
  size: number;
}

/**
 * One bar per observation, rising from a zero baseline: a positive value
 * extends above it and a negative value below it. The scale spans from the
 * lowest to the highest of the observations and zero, so all bars share one
 * baseline. A zero observation has no length.
 */
export function sparklineBars(values: number[]): SparklineBar[] {
  const normalizer = values.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0) || 1;
  const scaled = values.map((value) => value / normalizer);
  const high = scaled.reduce((peak, value) => Math.max(peak, value), 0);
  const low = scaled.reduce((floor, value) => Math.min(floor, value), 0);
  const span = high - low;
  return scaled.map((value) =>
    span
      ? { start: (high - Math.max(value, 0)) / span, size: Math.abs(value) / span }
      : { start: 0, size: 0 },
  );
}
