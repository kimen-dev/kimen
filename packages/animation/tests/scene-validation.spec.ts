// @spec:264-kimen-animation-foundation
import { createRequire } from 'node:module';
import { expect, it } from 'vitest';

import { sceneParts, type SceneDescriptor } from '../src/contracts/scene-definition.js';
import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { example as traceExample } from '../src/components/ki-scene-trace/gallery.js';
import { definition as trace } from '../src/scenes/trace.js';
import { causalChain, keyPhrase } from './fixtures/descriptors.js';

const require = createRequire(import.meta.url);
const Ajv = createRequire(require.resolve('eslint'))('ajv') as new () => {
  compile(schema: Record<string, unknown>): (value: unknown) => boolean;
};

it('S12 returns independent relative issues for lengths, enums and unknown fields', () => {
  const result = validateScene(causalChain, {
    type: 'causal-chain',
    data: { causes: ['One', 'Two'], links: ['maybe', 'negative'], loop: 'maybe', color: 'red' },
    say: ['Only one'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.color'],
    ['enum', 'data.links[0]'],
    ['enum', 'data.loop'],
    ['link-count', 'data.links'],
    ['caption-count', 'say'],
  ]);
  expect(sceneParts(causalChain)).toEqual([
    'cause-0',
    'cause-1',
    'cause-2',
    'cause-3',
    'link-0',
    'link-1',
    'link-2',
  ]);
});

it('bounds a word index with locale-aware segmentation and describes the runtime rule', () => {
  const source = {
    type: 'key-phrase',
    data: { phrase: 'Hola, mundo', keyword: 2 },
    say: ['One', 'Two'],
  };
  expect(validateScene(keyPhrase, source, 'es').issues).toEqual([
    { code: 'keyword-index', path: 'data.keyword', message: 'select a word in the phrase' },
  ]);
  expect(
    validateScene(keyPhrase, { ...source, data: { ...source.data, keyword: 1 } }, 'es').issues,
  ).toEqual([]);
  expect(JSON.stringify(sceneSchema(keyPhrase))).toContain('keyword-index');
});

it('rejects getters without consulting them', () => {
  const data = Object.defineProperty({}, 'phrase', {
    enumerable: true,
    get() {
      throw new Error('getter called');
    },
  });
  expect(validateScene(keyPhrase, { type: 'key-phrase', data, say: [] }).issues).toMatchObject([
    { code: 'unsafe-data', path: 'data.phrase' },
  ]);
});

it('emits exact schema constraints for the selected schedule and every list relation', () => {
  const generated = sceneSchema(causalChain);
  expect(generated.allOf).toContainEqual({
    oneOf: [2, 3, 4].map((count) => ({
      properties: {
        data: {
          properties: {
            causes: { minItems: count, maxItems: count },
            links: { minItems: count - 1, maxItems: count - 1 },
          },
        },
      },
    })),
  });
  expect(generated.properties.data.properties['loop']).toEqual({
    type: 'string',
    enum: ['open', 'reinforcing', 'balancing'],
  });
});

it('S20 agrees with JSON Schema for optional lists inside an optional object', () => {
  const descriptor = {
    ...causalChain,
    fields: {
      group: {
        kind: 'object',
        fields: {
          causes: { ...causalChain.fields.causes, required: false },
          links: { ...causalChain.fields.links, required: false },
        },
      },
    },
    parts: [],
    schedule: { profile: causalChain.schedule.profiles[2] },
    rules: [{ ...causalChain.rules[0], source: 'group.causes', path: 'group.links' }],
  } satisfies SceneDescriptor;
  const schema = sceneSchema(descriptor);
  delete schema['$schema'];
  // ESLint already ships Ajv. Use the supported schema subset without adding a dependency.
  const ajv = new Ajv();
  const check = ajv.compile(schema);
  const causes = ['One', 'Two'];
  const links = ['positive'];
  const cases = [
    [{}, true],
    [{ group: {} }, true],
    [{ group: { causes } }, true],
    [{ group: { links } }, true],
    [{ group: { causes, links } }, true],
    [{ group: { causes, links: [...links, ...links] } }, false],
  ] as const;
  for (const [data, valid] of cases) {
    const input = { type: descriptor.id, data, say: ['First', 'Second'] };
    expect(validateScene(descriptor, input).ok, JSON.stringify(data)).toBe(valid);
    expect(check(input), JSON.stringify(data)).toBe(valid);
  }
  expect(() =>
    sceneSchema({
      ...descriptor,
      schedule: { ...causalChain.schedule, list: 'group.causes' },
    }),
  ).toThrow('required list');
  expect(() =>
    sceneSchema({
      ...descriptor,
      fields: { group: { kind: 'object', fields: { causes: causalChain.fields.causes } } },
      schedule: { ...causalChain.schedule, list: 'group.causes' },
      rules: [],
    }),
  ).toThrow('required list');
});

it('S9 publishes the same line and row-width bounds that Trace validates at runtime', () => {
  const schema = sceneSchema(trace.descriptor);
  delete schema['$schema'];
  const check = new Ajv().compile(schema);
  const { snapshots, ...withoutSnapshots } = traceExample.data;
  expect(snapshots).toHaveLength(4);
  expect(check({ ...traceExample, data: withoutSnapshots })).toBe(true);
  for (const lineCount of [2, 5, 6]) {
    for (const variableCount of [2, 3, 6]) {
      const data = {
        ...withoutSnapshots,
        code: Array.from({ length: lineCount }, () => 'code'),
        vars: Array.from({ length: variableCount }, () => 'v'),
      };
      for (const [line, width, valid] of [
        [lineCount - 1, variableCount, true],
        [lineCount, variableCount, false],
        [lineCount - 1, variableCount - 1, false],
        [99, variableCount, false],
      ] as const) {
        const rows = Array.from({ length: 4 }, () => ({
          line,
          values: Array.from({ length: width }, () => 'value'),
        }));
        const input = { ...traceExample, data: { ...data, snapshots: rows } };
        expect(validateScene(trace.descriptor, input).ok).toBe(valid);
        expect(
          check(input),
          `${String(lineCount)} lines, ${String(variableCount)} vars, line ${String(line)}, width ${String(width)}`,
        ).toBe(valid);
      }
    }
  }
});
