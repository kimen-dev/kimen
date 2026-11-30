import {
  chartContracts,
  chartLimits,
  chartOrientations,
  chartUnits,
} from './generated/chart-contract.js';

export const chartPropKinds = [
  'chart-data',
  'chart-channel',
  'chart-measure',
  'chart-category',
  'chart-position',
  'chart-scale-measure',
  'chart-field',
  'chart-quantity',
  'chart-line',
  'chart-domain',
  'chart-markers',
  'chart-nodes',
  'chart-links',
  'sparkline-values',
] as const;

export type ChartPropKind =
  | 'chart-data'
  | 'chart-channel'
  | 'chart-measure'
  | 'chart-category'
  | 'chart-position'
  | 'chart-scale-measure'
  | 'chart-field'
  | 'chart-quantity'
  | 'chart-line'
  | 'chart-domain'
  | 'chart-markers'
  | 'chart-nodes'
  | 'chart-links'
  | 'sparkline-values';

/** JSON Schema vocabulary used by the built-in structured chart profiles. */
export type ChartPropShape =
  | { type: 'string'; enum?: readonly string[]; pattern?: string }
  | { type: 'number' | 'integer'; minimum?: number; maximum?: number; exclusiveMinimum?: number }
  | { type: 'boolean' | 'null' }
  | { type: 'array'; items: ChartPropShape; minItems?: number; maxItems?: number }
  | {
      type: 'object';
      properties: Record<string, ChartPropShape>;
      required: readonly string[];
      additionalProperties: false | ChartPropShape;
    }
  | { anyOf: readonly ChartPropShape[] };

const object = (
  properties: Record<string, ChartPropShape>,
  required: readonly string[],
): ChartPropShape => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});
const textPatterns = new Map<string, RegExp>();
const text = (pattern?: RegExp): ChartPropShape => {
  if (!pattern) return { type: 'string' };
  textPatterns.set(pattern.source, pattern);
  return { type: 'string', pattern: pattern.source };
};
const enumeration = (...values: string[]): ChartPropShape => ({ type: 'string', enum: values });
const nonBlank = text(/\S/u);
const fraction: ChartPropShape = { type: 'integer', minimum: 0, maximum: 100 };
const common = { field: nonBlank, title: text() };
const aggregate = enumeration('sum', 'mean', 'count', 'min', 'max');
const styles = enumeration('full', 'long', 'medium', 'short');
const channel = (
  kind: ChartPropShape,
  format?: ChartPropShape,
  extra?: Record<string, ChartPropShape>,
) =>
  object(
    {
      ...common,
      ...extra,
      type: kind,
      ...(format && { format }),
    },
    ['field', 'type'],
  );
const cell: ChartPropShape = {
  anyOf: [text(), { type: 'number' }, { type: 'boolean' }, { type: 'null' }],
};

const unit = `(?:${chartUnits.join('|')})`;
// Compile the built-in unit vocabulary once, alongside the literal patterns.
const unitPattern = new RegExp(`^${unit}(?:-per-${unit})?$`, 'u');
const numberOptions = {
  notation: enumeration('standard', 'compact'),
  minimumFractionDigits: fraction,
  maximumFractionDigits: fraction,
};
const numberFormat: ChartPropShape = {
  anyOf: [
    object({ ...numberOptions, style: enumeration('decimal', 'percent') }, []),
    object({ ...numberOptions, style: enumeration('currency'), currency: text(/^[A-Za-z]{3}$/u) }, [
      'currency',
    ]),
    object({ ...numberOptions, style: enumeration('unit'), unit: text(unitPattern) }, [
      'style',
      'unit',
    ]),
  ],
};
const quantity = enumeration('quantitative');
const number = channel(quantity, numberFormat);
const measure = channel(quantity, numberFormat, { aggregate });
const scaleMeasure = channel(quantity, numberFormat, { aggregate, zero: { type: 'boolean' } });
const category = channel(enumeration('nominal', 'ordinal'));
const date = channel(
  enumeration('temporal'),
  object({ dateStyle: styles, timeStyle: styles, timeZone: nonBlank }, []),
);
const position: ChartPropShape = { anyOf: [category, number, date] };

const finite: ChartPropShape = { type: 'number' };
const positive: ChartPropShape = { type: 'number', exclusiveMinimum: 0 };
const list = (items: ChartPropShape, minItems: number, maxItems: number): ChartPropShape => ({
  type: 'array',
  items,
  minItems,
  maxItems,
});

const shapes: Record<ChartPropKind, ChartPropShape> = {
  'chart-data': {
    anyOf: [
      object(
        {
          rows: {
            type: 'array',
            items: { type: 'object', properties: {}, required: [], additionalProperties: cell },
          },
        },
        ['rows'],
      ),
      object({ source: nonBlank }, ['source']),
    ],
  },
  'chart-channel': { anyOf: [category, scaleMeasure, date] },
  'chart-category': category,
  'chart-position': position,
  'chart-measure': measure,
  'chart-scale-measure': scaleMeasure,
  'chart-field': object({ field: nonBlank }, ['field']),
  'chart-quantity': number,
  'chart-line': object({ field: nonBlank, label: nonBlank }, ['field', 'label']),
  'chart-domain': list(finite, 2, 2),
  'chart-markers': list(
    object({ label: nonBlank, value: finite }, ['label', 'value']),
    0,
    chartLimits.markers,
  ),
  'chart-nodes': list(
    object(
      {
        id: nonBlank,
        label: nonBlank,
        column: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
      },
      ['id', 'label', 'column'],
    ),
    2,
    chartLimits.nodes,
  ),
  'chart-links': list(
    object({ source: nonBlank, target: nonBlank, value: positive }, ['source', 'target', 'value']),
    1,
    chartLimits.links,
  ),
  'sparkline-values': {
    anyOf: [
      { type: 'array', minItems: 2, items: { type: 'number' } },
      text(
        /^\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?:\s*,\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)+\s*$/u,
      ),
    ],
  },
};

export function chartPropSchema(kind: ChartPropKind): ChartPropShape {
  return structuredClone(shapes[kind]);
}

function accepts(data: unknown, shape: ChartPropShape): boolean {
  if ('anyOf' in shape) return shape.anyOf.some((part) => accepts(data, part));
  switch (shape.type) {
    case 'string':
      return (
        typeof data === 'string' &&
        (!shape.enum || shape.enum.includes(data)) &&
        (!shape.pattern || textPatterns.get(shape.pattern)?.test(data) === true)
      );
    case 'boolean':
      return typeof data === 'boolean';
    case 'null':
      return data === null;
    case 'number':
    case 'integer':
      return (
        typeof data === 'number' &&
        Number.isFinite(data) &&
        (shape.type !== 'integer' || Number.isInteger(data)) &&
        (shape.exclusiveMinimum === undefined || data > shape.exclusiveMinimum) &&
        (shape.minimum === undefined || data >= shape.minimum) &&
        (shape.maximum === undefined || data <= shape.maximum)
      );
    case 'array':
      return (
        Array.isArray(data) &&
        data.length >= (shape.minItems ?? 0) &&
        data.length <= (shape.maxItems ?? Infinity) &&
        data.every((item) => accepts(item, shape.items))
      );
    case 'object':
      if (data === null || typeof data !== 'object' || Array.isArray(data)) return false;
      return (
        shape.required.every((name) => Object.hasOwn(data, name)) &&
        Object.entries(data).every(([name, value]) => {
          const rule = Object.hasOwn(shape.properties, name)
            ? shape.properties[name]
            : shape.additionalProperties;
          return Boolean(rule && accepts(value, rule));
        })
      );
  }
}

export function acceptsChartProp(data: unknown, kind: ChartPropKind): boolean {
  if (
    kind === 'sparkline-values' &&
    typeof data === 'string' &&
    data.split(',').some((item) => !Number.isFinite(Number(item)))
  )
    return false;
  if (!accepts(data, shapes[kind])) return false;
  if (kind === 'chart-domain') {
    const [low, high] = data as [number, number];
    return low < high;
  }
  if (data === null || typeof data !== 'object' || !Object.hasOwn(data, 'format')) return true;
  const { type, format } = data as { type: string; format: Record<string, unknown> };
  try {
    if (type === 'quantitative') {
      new Intl.NumberFormat(undefined, {
        ...format,
        style: format['style'] ?? (format['currency'] ? 'currency' : 'decimal'),
      } as Intl.NumberFormatOptions);
    } else if (type === 'temporal') {
      new Intl.DateTimeFormat(undefined, format);
    }
    return true;
  } catch {
    return false;
  }
}

export interface ChartPlotContract {
  readonly required: Readonly<Record<string, ChartPlotProfile>>;
  readonly optional: Readonly<Record<string, ChartPlotProfile>>;
}

const contracts: Readonly<Record<string, ChartPlotContract>> = chartContracts;

export function chartPlotContracts(): [string, ChartPlotContract][] {
  return structuredClone(Object.entries(contracts));
}

export function chartPlotContract(type: unknown): ChartPlotContract | undefined {
  return typeof type === 'string' && Object.hasOwn(contracts, type) ? contracts[type] : undefined;
}

const plotFields = new Set(
  chartPlotContracts().flatMap(([, plot]) => [
    ...Object.keys(plot.required),
    ...Object.keys(plot.optional),
  ]),
);
export const isChartPlotField = (name: string): boolean => plotFields.has(name);

const chartOptions = {
  string: text(),
  boolean: { type: 'boolean' },
  orientation: enumeration(...chartOrientations),
  'bin-count': { type: 'integer', minimum: 1, maximum: chartLimits.bins },
  'positive-number': positive,
} satisfies Record<string, ChartPropShape>;

export type ChartPlotProfile =
  | ChartPropKind
  | 'string'
  | 'boolean'
  | 'orientation'
  | 'bin-count'
  | 'positive-number';

export function chartPlotProfile(profile: ChartPlotProfile): ChartPropShape {
  switch (profile) {
    case 'string':
    case 'boolean':
    case 'orientation':
    case 'bin-count':
    case 'positive-number':
      return structuredClone(chartOptions[profile]);
    default:
      return chartPropSchema(profile);
  }
}

export function acceptsChartPlotProp(value: unknown, profile: ChartPlotProfile): boolean {
  switch (profile) {
    case 'string':
    case 'boolean':
    case 'orientation':
    case 'bin-count':
    case 'positive-number':
      return accepts(value, chartOptions[profile]);
    default:
      return acceptsChartProp(
        typeof value === 'string' ? readChartProp(value, profile) : value,
        profile,
      );
  }
}

/** The renderer may write only these built-in element properties as structured data. */
export function chartProperty(tag: unknown, name: string): ChartPropKind | undefined {
  if (tag === 'ki-sparkline' && name === 'values') return 'sparkline-values';
  if (tag !== 'ki-chart') return undefined;
  if (name === 'data') return 'chart-data';
  if (name === 'x') return 'chart-channel';
  if (name === 'y') return 'chart-scale-measure';
  if (name === 'line') return 'chart-line';
  if (name === 'domain') return 'chart-domain';
  if (name === 'markers') return 'chart-markers';
  if (name === 'nodes') return 'chart-nodes';
  if (name === 'links') return 'chart-links';
  if (name === 'color' || name === 'size' || name === 'label') return 'chart-field';
  return undefined;
}

/** Decode the canonical transport value. The sparkline also has an HTML number-list form. */
export function readChartProp(value: string, kind: ChartPropKind): unknown {
  if (kind === 'sparkline-values' && !value.trimStart().startsWith('[')) return value;
  try {
    return JSON.parse(value, (name, parsed: unknown) => {
      if (name === '__proto__' || name === 'constructor' || name === 'prototype')
        throw new TypeError('Forbidden chart field');
      return parsed;
    }) as unknown;
  } catch {
    return undefined;
  }
}

/** Keeps the existing scalar live-update transport for the chart property profiles. */
export function normalizeChartProps(data: unknown): void {
  if (data === null || typeof data !== 'object') return;
  const root = (data as { root?: unknown }).root;
  const visit = (value: unknown) => {
    if (value === null || typeof value !== 'object') return;
    const { component, props, slots } = value as {
      component?: unknown;
      props?: Record<string, unknown>;
      slots?: Record<string, unknown>;
    };
    if (props && typeof props === 'object' && !Array.isArray(props)) {
      for (const [name, property] of Object.entries(props)) {
        if (property !== null && typeof property === 'object' && chartProperty(component, name)) {
          props[name] = JSON.stringify(property);
        }
      }
    }
    if (slots && typeof slots === 'object') {
      for (const children of Object.values(slots)) {
        if (Array.isArray(children)) children.forEach(visit);
      }
    }
  };
  visit(root);
}
