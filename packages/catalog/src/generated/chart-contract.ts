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
    },
    optional: { max: 'positive-number' },
  },
  sankey: {
    required: { nodes: 'chart-nodes', links: 'chart-links' },
    optional: { highlight: 'string' },
  },
} as const;

export const chartLimits = { bins: 100, markers: 8, nodes: 64, links: 200 } as const;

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
