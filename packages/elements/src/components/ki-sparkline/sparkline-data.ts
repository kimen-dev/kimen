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
