import { clonePlain } from './plain-clone.js';
import type { CatalogEntry, CatalogPropConstraint } from './validate.js';
import {
  chartContracts,
  chartLimits,
  chartOrientations,
  chartUnits,
  histogramScale,
  measurementTones,
  radarAxesMatch,
  sankeyProblem,
} from './generated/chart-contract.js';

export const chartPropKinds = [
  'chart-data',
  'chart-channel',
  'chart-measure',
  'chart-category',
  'chart-position',
  'chart-scale-measure',
  'chart-field',
  'chart-size',
  'chart-color',
  'chart-period',
  'chart-statuses',
  'meter-thresholds',
  'chart-quantity',
  'chart-line',
  'chart-domain',
  'chart-axes',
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
  | 'chart-size'
  | 'chart-color'
  | 'chart-period'
  | 'chart-statuses'
  | 'meter-thresholds'
  | 'chart-quantity'
  | 'chart-line'
  | 'chart-domain'
  | 'chart-axes'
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
  'chart-field': field,
  'chart-size': object({ field: nonBlank, type: quantity, format: numberFormat }, ['field']),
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
  'chart-quantity': number,
  'chart-line': object({ field: nonBlank, label: nonBlank }, ['field', 'label']),
  'chart-domain': list(finite, 2, 2),
  'chart-axes': list(nonBlank, chartLimits.minAxes, chartLimits.maxAxes),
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
  return clonePlain(shapes[kind]);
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
  if (kind === 'chart-axes') return radarAxesMatch(data as string[]);
  if (kind === 'chart-domain') {
    const [low, high] = data as [number, number];
    return low < high;
  }
  if (data === null || typeof data !== 'object' || !Object.hasOwn(data, 'format')) return true;
  const { type, format } = data as { type: string; format: Record<string, unknown> };
  try {
    if (type === 'quantitative' || kind === 'chart-size') {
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

function eligiblePlot(
  type: string,
  plot: ChartPlotContract,
  props: CatalogEntry['props'],
): boolean {
  return (
    props['type']?.values?.includes(type) === true &&
    Object.keys(plot.required).every((name) => Object.hasOwn(props, name)) &&
    Object.entries(props).every(
      ([name, constraint]) =>
        !constraint.required ||
        !isChartPlotField(name) ||
        Object.hasOwn(plot.required, name) ||
        Object.hasOwn(plot.optional, name),
    )
  );
}

function effectivePlotContract(
  type: string,
  plot: ChartPlotContract,
  props: CatalogEntry['props'],
): ChartPlotContract | undefined {
  if (!eligiblePlot(type, plot, props)) return undefined;
  const required = { ...plot.required };
  const optional: Record<string, ChartPlotProfile> = {};
  for (const [name, profile] of Object.entries(plot.optional)) {
    if (!Object.hasOwn(props, name)) continue;
    (props[name]?.required ? required : optional)[name] = profile;
  }
  return Object.entries(required).every(
    ([name, profile]) => effectivePlotShape(profile, props[name]) !== false,
  )
    ? { required, optional }
    : undefined;
}

export function chartPlotContracts(props?: CatalogEntry['props']): [string, ChartPlotContract][] {
  return clonePlain(
    Object.entries(contracts).flatMap(([type, plot]) => {
      const contract = props === undefined ? plot : effectivePlotContract(type, plot, props);
      return contract ? [[type, contract]] : [];
    }),
  );
}

export function chartPlotContract(
  type: unknown,
  props: CatalogEntry['props'],
): ChartPlotContract | undefined {
  if (typeof type !== 'string' || !Object.hasOwn(contracts, type)) return undefined;
  const plot = contracts[type];
  return plot && effectivePlotContract(type, plot, props);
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

function plotShape(profile: ChartPlotProfile): ChartPropShape {
  switch (profile) {
    case 'string':
    case 'boolean':
    case 'orientation':
    case 'bin-count':
    case 'positive-number':
      return chartOptions[profile];
    default:
      return shapes[profile];
  }
}

const emptyOrNonBlank = text(/^(?:$|[\s\S]*\S)/u);

function effectivePlotShape(
  profile: ChartPlotProfile,
  constraint?: CatalogPropConstraint,
): ChartPropShape | false {
  const shape = plotShape(profile);
  if (!constraint) return shape;
  if (profile === 'bin-count' || profile === 'positive-number') {
    if (constraint.type === 'number-or-string') return shape;
    if (constraint.type !== 'number' || !('type' in shape)) return false;
    if (shape.type !== 'number' && shape.type !== 'integer') return false;
    const minimum = Math.max(constraint.minimum ?? -Infinity, shape.minimum ?? -Infinity);
    const maximum = Math.min(constraint.maximum ?? Infinity, shape.maximum ?? Infinity);
    const first = shape.type === 'integer' ? Math.ceil(minimum) : minimum;
    if (first > maximum || maximum <= (shape.exclusiveMinimum ?? -Infinity)) return false;
    return {
      ...shape,
      ...(constraint.minimum === undefined ? {} : { minimum }),
      ...(constraint.maximum === undefined ? {} : { maximum }),
    };
  }
  if (profile === 'boolean') return constraint.type === 'boolean' && shape;
  if (constraint.type === 'enum') {
    const declared = new Set([
      ...(constraint.values ?? []),
      ...(constraint.deprecatedValues ?? []),
    ]);
    const values =
      profile === 'orientation'
        ? chartOrientations.filter((value) => declared.has(value))
        : [...declared];
    const accepted = values.filter(
      (value) =>
        (!constraint.required || value.trim() !== '') && acceptsChartPlotProp(value, profile),
    );
    return accepted.length ? enumeration(...accepted) : false;
  }
  if (constraint.type !== 'string' && constraint.type !== 'number-or-string') return false;
  if (profile === 'string' && constraint.required)
    return constraint.allowEmpty ? emptyOrNonBlank : nonBlank;
  return shape;
}

export function chartPlotProfile(profile: ChartPlotProfile): ChartPropShape;
export function chartPlotProfile(
  profile: ChartPlotProfile,
  constraint: CatalogPropConstraint,
): ChartPropShape | false;
export function chartPlotProfile(
  profile: ChartPlotProfile,
  constraint?: CatalogPropConstraint,
): ChartPropShape | false {
  return clonePlain(effectivePlotShape(profile, constraint));
}

export function acceptsChartPlotProp(
  value: unknown,
  profile: ChartPlotProfile,
  constraint?: CatalogPropConstraint,
): boolean {
  const shape = effectivePlotShape(profile, constraint);
  if (!shape) return false;
  if (constraint?.type === 'enum') return accepts(value, shape);
  switch (profile) {
    case 'string':
    case 'boolean':
    case 'orientation':
    case 'bin-count':
    case 'positive-number':
      return accepts(value, shape);
    default:
      return acceptsChartProp(
        typeof value === 'string' ? readChartProp(value, profile) : value,
        profile,
      );
  }
}

/** Cross-property checks after required props and individual profiles pass. */
export function chartPlotProblem(
  type: unknown,
  props: Readonly<Record<string, unknown>>,
): { name: string; message: string } | undefined {
  const prop = (name: ChartPropKind, key: string) => {
    const value = props[key];
    return typeof value === 'string' ? readChartProp(value, name) : undefined;
  };
  if (type === 'sankey') {
    const nodes = prop('chart-nodes', 'nodes') as Parameters<typeof sankeyProblem>[0];
    const links = prop('chart-links', 'links') as Parameters<typeof sankeyProblem>[1];
    const name = sankeyProblem(nodes, links);
    if (name === 'nodes') return { name, message: 'Sankey node IDs must be unique' };
    if (name === 'links')
      return {
        name,
        message: 'Sankey links must connect declared nodes in increasing column order',
      };
  }

  if (type !== 'histogram' && type !== 'radar') return undefined;
  const data = prop('chart-data', 'data') as { rows?: readonly Record<string, unknown>[] };
  const x = prop('chart-channel', 'x') as { field: string };
  const column = () =>
    (data.rows ?? []).map((row) => (Object.hasOwn(row, x.field) ? row[x.field] : undefined));
  if (type === 'radar' && data.rows) {
    const axes = prop('chart-axes', 'axes') as readonly string[];
    if (
      !radarAxesMatch(
        axes,
        column().filter((value) => value !== null && value !== undefined),
      )
    )
      return { name: 'axes', message: 'Radar axes must match the inline x categories' };
  }
  if (type === 'histogram' && typeof props['bin-width'] === 'number') {
    const domain = prop('chart-domain', 'domain') as readonly [number, number] | undefined;
    let [low, high] = domain ?? [Infinity, -Infinity];
    if (!domain) {
      for (const value of column()) {
        if (typeof value !== 'number') continue;
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
    }
    if (low < high && !histogramScale(low, high, props['bin-width']))
      return {
        name: 'bin-width',
        message: `Histogram width may produce at most ${String(chartLimits.bins)} bins`,
      };
  }
  return undefined;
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
  if (name === 'size') return 'chart-size';
  if (name === 'label' || name === 'href-field' || name === 'summary') return 'chart-field';
  if (name === 'line') return 'chart-line';
  if (name === 'domain') return 'chart-domain';
  if (name === 'axes') return 'chart-axes';
  if (name === 'markers') return 'chart-markers';
  if (name === 'nodes') return 'chart-nodes';
  if (name === 'links') return 'chart-links';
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
