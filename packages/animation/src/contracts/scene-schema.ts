import {
  assertSceneDescriptor,
  fieldAt,
  quantityPatterns,
  requiredFieldAt,
  type SceneDescriptor,
  type SceneField,
  type SceneFields,
  sceneTextPattern,
} from './scene-definition.js';

type JsonSchema = Record<string, unknown>;
const exact = (count: number) => ({ minItems: count, maxItems: count });

function fieldSchema(field: SceneField): JsonSchema {
  switch (field.kind) {
    case 'object':
      return objectSchema(field.fields);
    case 'list':
      return {
        type: 'array',
        minItems: field.min,
        maxItems: field.max,
        items: fieldSchema(field.item),
      };
    case 'text': {
      const format = field.pattern && sceneTextPattern(field.pattern.source);
      if (field.pattern && !format) throw new RangeError('Unsupported scene text pattern');
      const patterns = [
        ...(field.nonblank ? [{ pattern: '\\S' }] : []),
        ...(field.template ? [{ pattern: '\\{n\\}' }] : []),
        ...(format ? [{ pattern: format.source }] : []),
      ];
      return {
        type: 'string',
        ...(field.min !== undefined ? { minLength: field.min } : {}),
        ...(field.max !== undefined ? { maxLength: field.max } : {}),
        ...(field.enum ? { enum: field.enum } : {}),
        ...(patterns.length === 1 ? patterns[0] : {}),
        ...(patterns.length > 1 ? { allOf: patterns } : {}),
      };
    }
    default:
      return {
        type: field.kind,
        ...(field.min !== undefined ? { minimum: field.min } : {}),
        ...(field.max !== undefined ? { maximum: field.max } : {}),
        ...(field.enum ? { enum: field.enum } : {}),
      };
  }
}

function objectSchema(fields: SceneFields) {
  return {
    type: 'object',
    properties: Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, fieldSchema(field)]),
    ),
    required: Object.entries(fields)
      .filter(([, field]) => field.required)
      .map(([key]) => key),
    additionalProperties: false,
  };
}

function dataChecks(entries: readonly (readonly [string, JsonSchema])[]) {
  const properties: Record<string, JsonSchema> = {};
  for (const [path, statement] of entries) {
    const names = path.split('.');
    let cursor = properties;
    for (const name of names.slice(0, -1)) {
      const next = cursor[name] ?? { properties: {} };
      cursor[name] = next;
      cursor = next['properties'] as Record<string, JsonSchema>;
    }
    const leaf = names.at(-1);
    if (leaf) cursor[leaf] = statement;
  }
  return { properties };
}

function present(path: string): JsonSchema {
  const [head = '', ...tail] = path.split('.');
  return {
    required: [head],
    ...(tail.length ? { properties: { [head]: present(tail.join('.')) } } : {}),
  };
}

/** Generate the closed JSON Schema for all expressible descriptor constraints. */
export function sceneSchema(descriptor: SceneDescriptor): JsonSchema & {
  properties: { type: { const: string }; data: ReturnType<typeof objectSchema>; say: JsonSchema };
  allOf?: readonly JsonSchema[];
} {
  assertSceneDescriptor(descriptor);
  const { schedule } = descriptor;
  const rules = descriptor.rules ?? [];
  const allOf: JsonSchema[] = [];
  if ('profiles' in schedule) {
    allOf.push({
      oneOf: Object.entries(schedule.profiles).map(([count, profile]) => ({
        properties: {
          data: dataChecks([[schedule.list, exact(Number(count))]]),
          say: exact(profile.steps.length),
        },
      })),
    });
  }
  for (const rule of rules) {
    if (
      rule.kind !== 'number-max-offset' &&
      rule.kind !== 'list-length-offset' &&
      rule.kind !== 'row-index' &&
      rule.kind !== 'row-length'
    )
      continue;
    const source = fieldAt(descriptor.fields, rule.source);
    const target = fieldAt(descriptor.fields, rule.path);
    if (rule.kind === 'number-max-offset') {
      if (source?.kind !== 'integer') continue;
      const { min, max } = source;
      // Keep the emitted schema bounded. Wider integer or continuous domains use runtime validation.
      if (
        min === undefined ||
        max === undefined ||
        !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max) ||
        max - min >= 128
      )
        continue;
      const required = requiredFieldAt(descriptor.fields, rule.source);
      for (let count = min; count <= max; count += 1) {
        const maximum = count + rule.offset;
        if (
          target &&
          (target.kind === 'number' || target.kind === 'integer') &&
          target.max !== undefined &&
          maximum >= target.max
        )
          break;
        const match = dataChecks([[rule.source, { const: count }]]);
        allOf.push({
          if: { properties: { data: required ? match : { allOf: [present(rule.source), match] } } },
          then: { properties: { data: dataChecks([[rule.path, { maximum }]]) } },
        });
      }
      continue;
    }
    if (source?.kind !== 'list' || target?.kind !== 'list') continue;
    const branches: JsonSchema[] = [];
    for (let count = source.min; count <= source.max; count += 1) {
      let constraint: JsonSchema;
      if (rule.kind === 'list-length-offset') {
        const linked = count + rule.offset;
        if (linked < target.min || linked > target.max) continue;
        constraint = exact(linked);
      } else {
        const cell = rule.kind === 'row-index' ? { minimum: 0, maximum: count - 1 } : exact(count);
        constraint = { items: dataChecks([[rule.field, cell]]) };
      }
      branches.push({
        properties: {
          data: dataChecks([
            [rule.source, exact(count)],
            [
              rule.path,
              rule.path === rule.source ? { ...exact(count), ...constraint } : constraint,
            ],
          ]),
        },
      });
    }
    const optional = [rule.source, rule.path].filter(
      (path) => !requiredFieldAt(descriptor.fields, path),
    );
    if (optional.length) {
      allOf.push({
        if: { properties: { data: { allOf: optional.map(present) } } },
        then: branches.length ? { oneOf: branches } : false,
      });
    } else {
      if (!branches.length) throw new Error(`No valid length for ${rule.code}`);
      allOf.push({ oneOf: branches });
    }
  }
  for (const rule of descriptor.quantityRules ?? []) {
    const entry = (pattern: string) =>
      rule.field === undefined ? { pattern } : dataChecks([[rule.field, { pattern }]]);
    const pattern =
      rule.kind === 'percentage-total'
        ? quantityPatterns.percentage
        : rule.kind === 'increasing-years'
          ? quantityPatterns.year
          : quantityPatterns.decimal;
    const list = fieldAt(descriptor.fields, rule.path);
    const positions =
      rule.kind === 'waterfall-total' && list?.kind === 'list'
        ? {
            oneOf: Array.from({ length: list.max - list.min + 1 }, (_, index) => {
              const count = index + list.min;
              return {
                ...exact(count),
                prefixItems: Array.from({ length: count - 1 }, (_, item) =>
                  item === 0 ? {} : entry(quantityPatterns.signed),
                ),
              };
            }),
          }
        : {};
    allOf.push({
      properties: { data: dataChecks([[rule.path, { items: entry(pattern), ...positions }]]) },
    });
  }
  const runtime = rules
    .filter(
      ({ kind }) =>
        kind === 'row-unique' || kind === 'percentage-total' || kind === 'candidate-pick',
    )
    .map(({ code, path, message }) => `${code}: data.${path} ${message}`);
  const description = runtime.length
    ? `${descriptor.question}\n\nRun Kimen scene validation after JSON Schema validation for these additional rules:\n${runtime.join('\n')}`
    : descriptor.question;
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: descriptor.name,
    description,
    $comment: [
      ...rules.filter((rule) => rule.kind !== 'list-length-offset'),
      ...(descriptor.quantityRules ?? []),
    ]
      .map(({ code, path, message }) => `${code}: data.${path} ${message}`)
      .join('\n'),
    type: 'object',
    required: ['type', 'data', 'say'],
    additionalProperties: false,
    properties: {
      type: { const: descriptor.id },
      data: objectSchema(descriptor.fields),
      say: {
        type: 'array',
        items: { type: 'string', maxLength: 280, pattern: '\\S' },
        ...('profile' in schedule ? exact(schedule.profile.steps.length) : {}),
      },
    },
    ...(allOf.length ? { allOf } : {}),
  };
}
