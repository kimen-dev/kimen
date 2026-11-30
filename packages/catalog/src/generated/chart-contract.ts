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
} as const;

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
