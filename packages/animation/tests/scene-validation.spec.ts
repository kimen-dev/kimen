import { definition as trace } from '../src/scenes/trace.js';
import { example as traceExample } from '../src/components/ki-scene-trace/gallery.js';
// @spec:264-kimen-animation-foundation
import { createRequire } from 'node:module';
import { expect, expectTypeOf, it } from 'vitest';

import {
  measurementLast,
  sceneParts,
  type SceneDescriptor,
  type SceneRule,
} from '../src/contracts/scene-definition.js';
import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition as unitChart } from '../src/scenes/unit-chart.js';
import unitChartExample from './fixtures/quantities/unit-chart.json';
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

it('reports each increasing value in a monotonically descending list', () => {
  const descriptor = {
    ...keyPhrase,
    fields: {
      stages: {
        kind: 'list',
        min: 2,
        max: 6,
        required: true,
        item: { kind: 'object', fields: { value: { kind: 'number', required: true } } },
      },
    },
    rules: [
      {
        kind: 'nonincreasing',
        path: 'stages',
        source: 'value',
        code: 'stage-order',
        message: 'must not exceed the previous stage count',
      },
    ],
  } satisfies SceneDescriptor;
  const parse = (values: number[]) =>
    validateScene(descriptor, {
      type: descriptor.id,
      data: { stages: values.map((value) => ({ value })) },
      say: ['First', 'Second'],
    });
  expect(parse([5, 5, 0]).ok).toBe(true);
  expect(parse([2, 4, 3, 5]).issues).toEqual(
    [1, 3].map((index) => ({
      code: 'stage-order',
      path: `data.stages[${String(index)}].value`,
      message: 'must not exceed the previous stage count',
    })),
  );
  expect(sceneSchema(descriptor)['$comment']).toContain('stage-order');
});

it('reports malformed quantities, arithmetic and year-order rules together', () => {
  const descriptor = {
    id: 'quantities',
    name: 'Quantities',
    family: causalChain.family,
    question: causalChain.question,
    use: causalChain.use,
    avoid: causalChain.avoid,
    quantityRules: [
      {
        kind: 'percentage-total',
        path: 'shares',
        field: 'share',
        code: 'share-total',
        message: 'must sum to 100%',
      },
      {
        kind: 'waterfall-total',
        path: 'bars',
        field: 'value',
        code: 'end-total',
        message: 'must balance',
      },
      {
        kind: 'increasing-years',
        path: 'years',
        code: 'year-order',
        message: 'must be strictly increasing',
      },
    ],
    fields: {
      shares: {
        kind: 'list',
        min: 2,
        max: 5,
        item: { kind: 'object', fields: { share: { kind: 'text', required: true } } },
      },
      bars: {
        kind: 'list',
        min: 3,
        max: 6,
        item: { kind: 'object', fields: { value: { kind: 'text', required: true } } },
      },
      years: { kind: 'list', min: 2, max: 6, item: { kind: 'text' } },
    },
    parts: [],
    schedule: { profile: causalChain.schedule.profiles[2] },
  } satisfies SceneDescriptor;
  const input = {
    type: descriptor.id,
    data: {
      shares: [{ share: '0%' }, { share: '99.9%' }],
      bars: [{ value: '0.1' }, { value: '0.2' }, { value: '0.31' }],
      years: ['1999', '1998', 'later'],
    },
    say: [],
  };
  expect(validateScene(descriptor, input).issues.map(({ code, path }) => [code, path])).toEqual([
    ['percentage', 'data.shares[0].share'],
    ['share-total', 'data.shares'],
    ['signed-value', 'data.bars[1].value'],
    ['end-total', 'data.bars[2].value'],
    ['year-order', 'data.years[1]'],
    ['year', 'data.years[2]'],
    ['caption-count', 'say'],
  ]);
  expect(
    validateScene(descriptor, {
      ...input,
      data: {
        shares: [{ share: '0.1%' }, { share: '99.9%' }],
        bars: [{ value: '0.1' }, { value: '+0.2' }, { value: '0.3' }],
        years: ['-1', '0'],
      },
      say: ['First', 'Second'],
    }).ok,
  ).toBe(true);
  expect(sceneSchema(descriptor)['$comment']).toContain('share-total: data.shares');
});

it('lets a foundation consumer read the source on every SceneRule', () => {
  const sourceOf = (rule: SceneRule): string => rule.source;
  expect(sourceOf(causalChain.rules[0])).toBe('causes');
});

it('projects trusted text formats into the validator and JSON Schema', () => {
  const descriptor = {
    ...keyPhrase,
    fields: {
      phrase: {
        kind: 'text',
        required: true,
        pattern: {
          source: measurementLast.source,
          code: 'quantity-format',
          message: 'must be a duration in seconds',
        },
      },
    },
    parts: [],
    rules: [],
  } satisfies SceneDescriptor;
  const schema = sceneSchema(descriptor);
  delete schema['$schema'];
  const check = new Ajv().compile(schema);
  const input = { type: descriptor.id, data: { phrase: 'slow' }, say: ['First', 'Second'] };
  expect(validateScene(descriptor, input).issues).toEqual([
    { code: 'quantity-format', path: 'data.phrase', message: 'must be a duration in seconds' },
  ]);
  expect(check(input)).toBe(false);
  const valid = { ...input, data: { phrase: 'Build  20 s' } };
  expect(validateScene(descriptor, valid).ok).toBe(true);
  expect(check(valid)).toBe(true);
});

it('rejects undeclared text formats without compiling their expressions', () => {
  const descriptor = {
    ...keyPhrase,
    fields: {
      phrase: {
        kind: 'text',
        required: true,
        pattern: { source: '^.*$', code: 'quantity-format', message: 'must contain a measurement' },
      },
    },
    parts: [],
    rules: [],
  } satisfies SceneDescriptor;
  const input = {
    type: descriptor.id,
    data: { phrase: 'unrestricted text' },
    say: ['First', 'Second'],
  };
  expect(validateScene(descriptor, input).issues).toEqual([
    { code: 'quantity-format', path: 'data.phrase', message: 'must contain a measurement' },
  ]);
  expect(() => sceneSchema(descriptor)).toThrow('Unsupported scene text pattern');
});

it('preserves extracted relative-rule discriminants', () => {
  expectTypeOf<Extract<SceneRule, { kind: 'list-length-offset' }>>().not.toBeNever();
  expectTypeOf<Extract<SceneRule, { kind: 'number-max-offset' }>>().not.toBeNever();
});

it('agrees with runtime validation for every bounded integer split', () => {
  const schema = sceneSchema(unitChart.descriptor);
  delete schema['$schema'];
  const check = new Ajv().compile(schema);
  for (let total = 2; total <= 40; total += 1) {
    for (let markedCount = 1; markedCount < 40; markedCount += 1) {
      const input = {
        ...unitChartExample,
        data: { ...unitChartExample.data, total, markedCount },
      };
      expect(check(input), `${String(markedCount)}/${String(total)}`).toBe(
        validateScene(unitChart.descriptor, input).ok,
      );
    }
  }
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
