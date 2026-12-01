// GENERATED from packages/elements/src/components/ki-chart/chart-contract.ts.
/** Per-plot props. The catalog build shares this table with the guarded and emitted schemas. */
export const chartContracts = {
  bar: {
    required: { data: 'chart-data', x: 'chart-category', y: 'chart-measure' },
    optional: {
      color: 'chart-field',
      orientation: 'orientation',
      stacked: 'boolean',
      highlight: 'string',
    },
  },
  line: {
    required: { data: 'chart-data', x: 'chart-position', y: 'chart-scale-measure' },
    optional: { color: 'chart-field' },
  },
  area: {
    required: { data: 'chart-data', x: 'chart-position', y: 'chart-measure' },
    optional: { color: 'chart-field' },
  },
  scatter: {
    required: { data: 'chart-data', x: 'chart-scale-measure', y: 'chart-scale-measure' },
    optional: { color: 'chart-field', size: 'chart-field', label: 'chart-field' },
  },
  donut: {
    required: { data: 'chart-data', x: 'chart-category', y: 'chart-measure' },
    optional: { 'center-label': 'string' },
  },
  heatmap: {
    required: {
      data: 'chart-data',
      x: 'chart-period',
      y: 'chart-category',
      color: 'chart-measure',
    },
    optional: {
      'low-label': 'string',
      'high-label': 'string',
      'no-data-label': 'string',
      'dense-label': 'string',
    },
  },
  'bar-list': {
    required: { data: 'chart-data', x: 'chart-category', y: 'chart-measure' },
    optional: { highlight: 'string', 'href-field': 'chart-field' },
  },
  tracker: {
    required: {
      data: 'chart-data',
      x: 'chart-period',
      y: 'chart-category',
      color: 'chart-field',
      statuses: 'chart-statuses',
    },
    optional: { summary: 'chart-field', 'no-data-label': 'string', 'dense-label': 'string' },
  },
  funnel: {
    required: { data: 'chart-data', x: 'chart-category', y: 'chart-measure' },
    optional: { highlight: 'string' },
  },
  histogram: {
    required: { data: 'chart-data', x: 'chart-quantity' },
    optional: {
      bins: 'bin-count',
      'bin-width': 'positive-number',
      domain: 'chart-domain',
      markers: 'chart-markers',
    },
  },
  combo: {
    required: {
      data: 'chart-data',
      x: 'chart-category',
      y: 'chart-measure',
      line: 'chart-line',
    },
    optional: { color: 'chart-field', stacked: 'boolean' },
  },
  radar: {
    required: {
      data: 'chart-data',
      x: 'chart-category',
      y: 'chart-quantity',
      color: 'chart-field',
      axes: 'chart-axes',
    },
    optional: { max: 'positive-number' },
  },
  sankey: {
    required: { nodes: 'chart-nodes', links: 'chart-links' },
    optional: { highlight: 'string' },
  },
} as const;

export const chartLimits = {
  bins: 100,
  markers: 8,
  nodes: 64,
  links: 200,
  minAxes: 5,
  maxAxes: 8,
} as const;

function decimalParts(value: number): readonly [bigint, number] {
  const [digits = '', exponent = '0'] = String(value).split('e');
  const point = digits.indexOf('.');
  const fraction = point < 0 ? 0 : digits.length - point - 1;
  return [BigInt(digits.replace('.', '')), Number(exponent) - fraction];
}

interface HistogramScale {
  start: bigint;
  span: bigint;
  step: bigint;
  exponent: number;
  count: number;
}

/** Calculate the interval count in the input numbers' shortest decimal representation. */
export function histogramScale(
  low: number,
  high: number,
  width?: number,
  count = 10,
): HistogramScale | undefined {
  if (
    !Number.isFinite(low) ||
    !Number.isFinite(high) ||
    high < low ||
    (width !== undefined && (!Number.isFinite(width) || width <= 0))
  )
    return undefined;
  const parts = [decimalParts(low), decimalParts(high), decimalParts(width ?? 0)] as const;
  const exponent = Math.min(...parts.map(([, power]) => power));
  const [start, end, step] = parts.map(
    ([digits, power]) => digits * 10n ** BigInt(power - exponent),
  ) as [bigint, bigint, bigint];
  const span = end - start;
  if (width !== undefined) count = Math.max(1, Number((span + step - 1n) / step));
  if (!Number.isInteger(count) || count < 1 || count > chartLimits.bins) return undefined;
  return { start, span, step, exponent, count };
}

export function radarAxesMatch(
  axes: readonly unknown[] | undefined,
  categories?: Iterable<unknown>,
): axes is readonly string[] {
  if (
    !Array.isArray(axes) ||
    axes.length < chartLimits.minAxes ||
    axes.length > chartLimits.maxAxes
  )
    return false;
  const names = new Set(axes);
  if (names.size !== axes.length || !axes.every((axis) => typeof axis === 'string' && axis.trim()))
    return false;
  if (categories === undefined) return true;
  const actual = new Set(categories);
  return actual.size === names.size && axes.every((axis) => actual.has(axis));
}

export function sankeyProblem(
  nodes: readonly { id: string; label: string; column: number }[],
  links: readonly { source: string; target: string; value: number }[],
): 'nodes' | 'links' | undefined {
  if (nodes.length < 2 || nodes.length > chartLimits.nodes) return 'nodes';
  const columns = new Map<string, number>();
  for (const { id, label, column } of nodes) {
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      typeof label !== 'string' ||
      !label.trim() ||
      columns.has(id) ||
      !Number.isSafeInteger(column) ||
      column < 0
    )
      return 'nodes';
    columns.set(id, column);
  }
  if (!links.length || links.length > chartLimits.links) return 'links';
  for (const { source, target, value } of links) {
    const from = columns.get(source);
    const to = columns.get(target);
    if (
      from === undefined ||
      to === undefined ||
      from >= to ||
      !Number.isFinite(value) ||
      value <= 0
    )
      return 'links';
  }
  return undefined;
}

export const measurementTones = ['success', 'warning', 'danger'] as const;

export const chartOrientations = ['vertical', 'horizontal'] as const;

/** ECMA-402 sanctioned units. Combine two with "-per-". */
export const chartUnits = [
  'acre',
  'bit',
  'byte',
  'celsius',
  'centimeter',
  'day',
  'degree',
  'fahrenheit',
  'fluid-ounce',
  'foot',
  'gallon',
  'gigabit',
  'gigabyte',
  'gram',
  'hectare',
  'hour',
  'inch',
  'kilobit',
  'kilobyte',
  'kilogram',
  'kilometer',
  'liter',
  'megabit',
  'megabyte',
  'meter',
  'microsecond',
  'mile',
  'mile-scandinavian',
  'milliliter',
  'millimeter',
  'millisecond',
  'minute',
  'month',
  'nanosecond',
  'ounce',
  'percent',
  'petabyte',
  'pound',
  'second',
  'stone',
  'terabit',
  'terabyte',
  'week',
  'yard',
  'year',
] as const;
