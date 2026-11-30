/** The finite set of structured values supported by the built-in chart contracts. */
export type ChartPropKind =
  | 'chart-data'
  | 'chart-channel'
  | 'chart-measure'
  | 'chart-field'
  | 'sparkline-values';

export const chartPropKinds = [
  'chart-data',
  'chart-channel',
  'chart-measure',
  'chart-field',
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
const text = (pattern?: string): ChartPropShape =>
  pattern ? { type: 'string', pattern } : { type: 'string' };
const enumeration = (...values: string[]): ChartPropShape => ({ type: 'string', enum: values });
const nonBlank = text('\\S');
const fraction: ChartPropShape = { type: 'integer', minimum: 0, maximum: 100 };
const common = {
  field: nonBlank,
  title: text(),
  aggregate: enumeration('sum', 'mean', 'count', 'min', 'max'),
  zero: { type: 'boolean' } as const,
};
const styles = enumeration('full', 'long', 'medium', 'short');
const channel = (kind: ChartPropShape, format?: ChartPropShape) =>
  object(
    {
      ...common,
      type: kind,
      ...(format && { format }),
    },
    ['field', 'type'],
  );
const cell: ChartPropShape = {
  anyOf: [text(), { type: 'number' }, { type: 'boolean' }, { type: 'null' }],
};

const measure = channel(
  enumeration('quantitative'),
  object(
    {
      style: enumeration('decimal', 'currency', 'percent', 'unit'),
      currency: text('^[A-Za-z]{3}$'),
      unit: nonBlank,
      notation: enumeration('standard', 'compact'),
      minimumFractionDigits: fraction,
      maximumFractionDigits: fraction,
    },
    [],
  ),
);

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
  'chart-channel': {
    anyOf: [
      channel(enumeration('nominal', 'ordinal')),
      measure,
      channel(
        enumeration('temporal'),
        object({ dateStyle: styles, timeStyle: styles, timeZone: nonBlank }, []),
      ),
    ],
  },
  'chart-measure': measure,
  'chart-field': object({ field: nonBlank }, ['field']),
  'sparkline-values': {
    anyOf: [
      { type: 'array', minItems: 2, items: { type: 'number' } },
      text(
        '^\\s*[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?(?:\\s*,\\s*[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?)+\\s*$',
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
        (!shape.pattern || new RegExp(shape.pattern, 'u').test(data))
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
  return accepts(data, shapes[kind]);
}

/** The renderer may write only these built-in element properties as structured data. */
export function chartProperty(tag: unknown, name: string): ChartPropKind | undefined {
  if (tag === 'ki-sparkline' && name === 'values') return 'sparkline-values';
  if (tag !== 'ki-chart') return undefined;
  if (name === 'data') return 'chart-data';
  if (name === 'x') return 'chart-channel';
  if (name === 'y') return 'chart-measure';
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
