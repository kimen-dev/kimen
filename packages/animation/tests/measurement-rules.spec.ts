import { expect, it } from 'vitest';

import {
  type SceneDescriptor,
  statedAmount,
  statedPercent,
  statedRate,
} from '../src/contracts/scene-definition.js';
import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';

const label = { kind: 'text', required: true } as const;
const amounts = { kind: 'list', item: label, min: 2, max: 6, required: true } as const;
const base = {
  id: 'measurements',
  name: 'Measurements',
  family: 'mechanisms',
  question: 'Where does it go?',
  use: 'To explain measurements.',
  avoid: 'For qualitative comparisons.',
  parts: [],
  schedule: { profile: { duration: 2, steps: [[0, 'Amounts are measured.']] } },
} as const;

it('reads bounded, unambiguous amounts, percentages and rates from labels', () => {
  expect(statedAmount('Route 2 120')).toBe(120);
  expect(statedAmount('Route 1e3')).toBeUndefined();
  expect(statedAmount('Route -10')).toBeUndefined();
  expect(statedPercent('target 80%')).toBe(80);
  expect(statedPercent('target 5.5%')).toBeUndefined();
  expect(statedPercent('5% to 10%')).toBeUndefined();
  expect(statedRate('In: 10 a minute')).toEqual({ value: 10, unit: 'a minute' });
  expect(statedRate('Route 2: 10 a minute')).toBeUndefined();
  expect(statedRate('Out: 1.5 a minute')).toBeUndefined();
});

it('carries runtime rule guidance and reports simultaneous rate and narration issues', () => {
  const descriptor: SceneDescriptor = {
    ...base,
    fields: { input: label, before: label, after: label },
    rules: [
      {
        kind: 'stock-balance',
        source: 'input',
        before: 'before',
        path: 'after',
        code: 'stock-balance',
        message: 'must reverse the imbalance',
      },
    ],
  };
  expect(sceneSchema(descriptor)['$comment']).toContain('stock-balance: data.after');
  const spec = {
    type: base.id,
    say: [],
    data: { input: 'In: 10 a minute', before: 'Out: 12 a minute', after: 'Out: 4 an hour' },
  };
  expect(validateScene(descriptor, spec).issues.map(({ code, path }) => [code, path])).toEqual([
    ['rate-unit', 'data.after'],
    ['stock-balance', 'data.after'],
    ['caption-count', 'say'],
  ]);
});

it('reports allocation errors for each mismatched row and column', () => {
  const descriptor: SceneDescriptor = {
    ...base,
    fields: {
      sources: amounts,
      ends: amounts,
      links: {
        kind: 'list',
        min: 2,
        max: 6,
        item: { kind: 'list', min: 2, max: 6, item: { kind: 'integer', min: 0 } },
      },
    },
    rules: [
      {
        kind: 'conserved-flow',
        source: 'sources',
        destination: 'ends',
        path: 'links',
        code: 'flow-allocation',
        message: 'must account for each amount',
      },
    ],
  };
  const spec = {
    type: base.id,
    say: ['Amounts.'],
    data: {
      sources: ['One 6', 'Two 4'],
      ends: ['A 4', 'B 6'],
      links: [
        [2, 1],
        [1, 3],
      ],
    },
  };
  expect(validateScene(descriptor, spec).issues.map(({ code, path }) => [code, path])).toEqual([
    ['flow-row-total', 'data.links[0]'],
    ['flow-column-total', 'data.ends[0]'],
    ['flow-column-total', 'data.ends[1]'],
  ]);
});

it('validates fractional output percentages and their crossing', () => {
  const descriptor: SceneDescriptor = {
    ...base,
    fields: {
      outputs: {
        kind: 'list',
        min: 2,
        max: 2,
        item: {
          kind: 'object',
          fields: {
            limit: label,
            value: { kind: 'number', required: true, min: 0, max: 100 },
          },
        },
      },
    },
    rules: [
      {
        kind: 'percent-crossing',
        source: 'outputs',
        path: 'outputs',
        code: 'percent-crossing',
        message: 'must cross the limit',
      },
    ],
  };
  expect(sceneSchema(descriptor)['$comment']).toContain('percent-crossing');
  const spec = (value: number) => ({
    type: base.id,
    say: ['Amounts.'],
    data: {
      outputs: [
        { limit: '80%', value },
        { limit: '80%', value: 59.5 },
      ],
    },
  });
  expect(validateScene(descriptor, spec(80.25)).issues).toEqual([]);
  expect(validateScene(descriptor, spec(79.75)).issues).toMatchObject([
    { code: 'percent-crossing', path: 'data.outputs[0].value' },
  ]);
});
