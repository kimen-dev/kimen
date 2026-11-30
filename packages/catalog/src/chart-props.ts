import {
  chartContracts,
  chartOrientations,
  chartUnits,
  measurementTones,
} from './generated/chart-contract.js';

/** The finite set of structured values supported by the built-in chart contracts. */
export type ChartPropKind =
  | 'chart-data'
  | 'chart-channel'
  | 'chart-measure'
  | 'chart-category'
  | 'chart-position'
  | 'chart-scale-measure'
  | 'chart-field'
  | 'chart-color'
  | 'chart-period'
  | 'chart-statuses'
  | 'meter-thresholds'
  | 'sparkline-values';

export const chartPropKinds = [
  'chart-data',
  'chart-channel',
  'chart-measure',
  'chart-category',
  'chart-position',
  'chart-scale-measure',
  'chart-field',
  'chart-color',
  'chart-period',
  'chart-statuses',
  'meter-thresholds',
  'sparkline-values',
] as const;

/** JSON Schema vocabulary used by the built-in structured chart profiles. */
export type ChartPropShape =
  | { type: 'string'; enum?: readonly string[]; pattern?: string }
  | { type: 'number' | 'integer'; minimum?: number; maximum?: number }
  | { type: 'boolean' | 'null' }
  | { type: 'array'; items: ChartPropShape; minItems?: number }
  | {
      type: 'object';
      properties: Record<string, ChartPropShape>;
      required: readonly string[];
      additionalProperties: false | ChartPropShape;
      propertyNames?: ChartPropShape;
      minProperties?: number;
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

const field = object({ field: nonBlank }, ['field']);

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
  'chart-field': field,
  'chart-color': { anyOf: [field, measure] },
  'chart-period': { anyOf: [category, date] },
  'chart-statuses': {
    type: 'object',
    properties: {},
    required: [],
    propertyNames: nonBlank,
    minProperties: 1,
    additionalProperties: object(
      { label: nonBlank, tone: enumeration(...measurementTones, 'none') },
      ['label', 'tone'],
    ),
  },
  'meter-thresholds': {
    type: 'array',
    items: object(
      {
        at: { type: 'number' },
        tone: enumeration(...measurementTones),
        status: nonBlank,
      },
      ['at', 'tone', 'status'],
    ),
  },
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
        (shape.minimum === undefined || data >= shape.minimum) &&
        (shape.maximum === undefined || data <= shape.maximum)
      );
    case 'array':
      return (
        Array.isArray(data) &&
        data.length >= (shape.minItems ?? 0) &&
        data.every((item) => accepts(item, shape.items))
      );
    case 'object': {
      if (data === null || typeof data !== 'object' || Array.isArray(data)) return false;
      const entries = Object.entries(data);
      return (
        entries.length >= (shape.minProperties ?? 0) &&
        shape.required.every((name) => Object.hasOwn(data, name)) &&
        entries.every(([name, value]) => {
          if (shape.propertyNames && !accepts(name, shape.propertyNames)) return false;
          const rule = Object.hasOwn(shape.properties, name)
            ? shape.properties[name]
            : shape.additionalProperties;
          return Boolean(rule && accepts(value, rule));
        })
      );
    }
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
} satisfies Record<string, ChartPropShape>;

export type ChartPlotProfile = ChartPropKind | 'string' | 'boolean' | 'orientation';

export function chartPlotProfile(profile: ChartPlotProfile): ChartPropShape {
  switch (profile) {
    case 'string':
    case 'boolean':
    case 'orientation':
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
  if (tag === 'ki-meter' && name === 'thresholds') return 'meter-thresholds';
  if (tag !== 'ki-chart') return undefined;
  if (name === 'data') return 'chart-data';
  if (name === 'x' || name === 'y') return 'chart-channel';
  if (name === 'color') return 'chart-color';
  if (name === 'statuses') return 'chart-statuses';
  if (name === 'size' || name === 'label' || name === 'href-field' || name === 'summary')
    return 'chart-field';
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
