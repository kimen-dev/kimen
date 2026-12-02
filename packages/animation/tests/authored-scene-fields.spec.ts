import { expect, it } from 'vitest';

import {
  assertSceneDescriptor,
  type SceneDescriptor,
  codeTextFormats,
} from '../src/contracts/scene-definition.js';
import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';

const descriptor: SceneDescriptor = {
  id: 'authored',
  name: 'Authored',
  family: 'examples',
  question: 'What happened?',
  use: 'To show authored data.',
  avoid: 'For executing live data.',
  parts: [],
  schedule: { profile: { duration: 6, steps: [[0, 'Begin.']] } },
  fields: {
    code: { kind: 'list', min: 2, max: 6, item: { kind: 'text' } },
    picks: { kind: 'list', min: 1, max: 1, item: { kind: 'text' } },
    frames: {
      kind: 'list',
      min: 1,
      max: 4,
      item: {
        kind: 'object',
        fields: {
          line: { kind: 'integer', required: true },
          values: { kind: 'list', min: 1, max: 5, item: { kind: 'text' }, required: true },
        },
      },
    },
    candidates: {
      kind: 'list',
      min: 1,
      max: 4,
      item: {
        kind: 'object',
        fields: {
          token: { kind: 'text', required: true },
          p: { kind: 'text', pattern: codeTextFormats.percentage, required: true },
        },
      },
    },
  },
  rules: [
    {
      kind: 'row-index',
      path: 'frames',
      source: 'code',
      field: 'line',
      code: 'line',
      message: 'must index a code line',
    },
    {
      kind: 'row-length',
      path: 'frames',
      source: 'code',
      field: 'values',
      code: 'values',
      message: 'must match the list length',
    },
    {
      kind: 'candidate-pick',
      path: 'picks',
      source: 'candidates',
      field: 'token',
      index: 0,
      code: 'pick',
      message: 'must occur among the candidates',
    },
    {
      kind: 'row-unique',
      path: 'candidates',
      source: 'candidates',
      field: 'token',
      code: 'duplicate',
      message: 'must be unique in the list',
    },
    {
      kind: 'percentage-total',
      path: 'candidates',
      source: 'candidates',
      field: 'p',
      code: 'total',
      message: 'must total at most 100%',
    },
  ],
};

it('reports malformed values and independent cross-field issues with their precise paths', () => {
  assertSceneDescriptor(descriptor);
  const input = {
    type: 'authored',
    data: {
      code: ['start', 'finish'],
      picks: ['missing'],
      frames: [{ line: 2, values: ['0'] }],
      candidates: [
        { token: 'a', p: '101%' },
        { token: 'a', p: '10%' },
      ],
    },
    say: ['Begin.'],
  };
  expect(validateScene(descriptor, input).issues.map(({ code, path }) => [code, path])).toEqual([
    ['format', 'data.candidates[0].p'],
    ['line', 'data.frames[0].line'],
    ['values', 'data.frames[0].values'],
    ['pick', 'data.picks[0]'],
    ['duplicate', 'data.candidates[1].token'],
  ]);
  input.data.candidates[0] = { token: 'b', p: '99.9%' };
  input.data.picks = ['a'];
  input.data.frames = [{ line: 0, values: ['2', '3'] }];
  expect(validateScene(descriptor, input).issues.map(({ code }) => code)).toEqual(['total']);
  input.data.candidates[1] = { token: 'a', p: '0.1%' };
  expect(validateScene(descriptor, input).ok).toBe(true);
});

it('carries numeric string syntax and runtime rule diagnostics into authoring schema', () => {
  const schema = sceneSchema(descriptor);
  expect(schema['$comment']).toContain('pick: data.picks must occur among the candidates');
  expect(schema['description']).toContain(
    'Run Kimen scene validation after JSON Schema validation',
  );
  expect(schema['description']).toContain('total: data.candidates must total at most 100%');
  expect(schema.properties.data.properties['candidates']).toMatchObject({
    items: { properties: { p: { type: 'string', pattern: codeTextFormats.percentage.source } } },
  });
});

it('reports an overfull valid subtotal alongside a malformed percentage', () => {
  const input = {
    type: 'authored',
    data: {
      candidates: [
        { token: 'a', p: 'bad' },
        { token: 'b', p: '70%' },
        { token: 'c', p: '60%' },
      ],
    },
    say: ['Begin.'],
  };
  expect(validateScene(descriptor, input).issues.map(({ code }) => code)).toEqual([
    'format',
    'total',
  ]);
});
