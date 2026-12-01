import {
  assertSceneDescriptor,
  fieldAt,
  requiredFieldAt,
  type SceneDescriptor,
  type SceneField,
  type SceneFields,
  textFormats,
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
      const patterns = [
        ...(field.nonblank ? [{ pattern: '\\S' }] : []),
        ...(field.template ? [{ pattern: '\\{n\\}' }] : []),
        ...(field.format ? [{ pattern: textFormats[field.format] }] : []),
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
      rule.kind !== 'list-length-offset' &&
      rule.kind !== 'row-index' &&
      rule.kind !== 'row-length'
    )
      continue;
    const source = fieldAt(descriptor.fields, rule.source);
    const target = fieldAt(descriptor.fields, rule.path);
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
  const runtime = rules
    .filter(
      ({ kind }) => kind !== 'list-length-offset' && kind !== 'row-index' && kind !== 'row-length',
    )
    .map(({ code, path, message }) => `${code}: data.${path} ${message}`);
  const runtimeGuide = runtime.length
    ? `Run Kimen scene validation after JSON Schema validation for these additional rules:\n${runtime.join('\n')}`
    : '';
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: descriptor.name,
    description: [descriptor.question, runtimeGuide].filter(Boolean).join('\n\n'),
    $comment: runtimeGuide,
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
