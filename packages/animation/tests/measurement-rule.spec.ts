import { expect, it } from 'vitest';

import {
  assertSceneDescriptor,
  measurementFirst,
  measurementLast,
  type SceneDescriptor,
  type SceneField,
} from '../src/contracts/scene-definition.js';
import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';

const endpoint = (source: string): SceneField => ({
  kind: 'text',
  required: true,
  pattern: { source, code: 'endpoint-format', message: 'must contain a measurement' },
});

const descriptor: SceneDescriptor = {
  id: 'measurement',
  name: 'Measurement',
  family: 'compare',
  question: 'How did measurements change?',
  use: 'To compare two moments.',
  avoid: 'Use a trend for several moments.',
  parts: [],
  fields: {
    rows: {
      kind: 'list',
      required: true,
      min: 2,
      max: 6,
      item: {
        kind: 'object',
        fields: {
          left: endpoint(measurementLast.source),
          right: endpoint(measurementFirst.source),
        },
      },
    },
  },
  rules: [
    {
      kind: 'measurement-unit',
      source: 'rows',
      path: 'rows',
      left: 'left',
      right: 'right',
      code: 'endpoint-unit',
      message: 'must use the same unit across all endpoints',
    },
  ],
  schedule: { profile: { duration: 2, steps: [[0, 'Read the measurements.']] } },
};

it('publishes the measurement patterns and the runtime-only unit constraint', () => {
  expect(() => {
    assertSceneDescriptor(descriptor);
  }).not.toThrow();
  const schema = sceneSchema(descriptor);
  expect(schema['$comment']).toBe(
    'endpoint-unit: data.rows must use the same unit across all endpoints',
  );
  expect(schema).toMatchObject({
    properties: {
      data: {
        properties: {
          rows: {
            items: {
              properties: {
                left: { pattern: measurementLast.source },
                right: { pattern: measurementFirst.source },
              },
            },
          },
        },
      },
    },
  });
});

it('reports mixed units on each endpoint even when a separate endpoint is malformed', () => {
  const result = validateScene(descriptor, {
    type: 'measurement',
    data: {
      rows: [
        { left: 'A  100 ms', right: '2 s  A' },
        { left: 'B  999999999999.00000001 ms', right: '5  B' },
      ],
    },
    say: ['Read the measurements.'],
  });
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['endpoint-format', 'data.rows[1].left'],
    ['endpoint-unit', 'data.rows[0].right'],
    ['endpoint-unit', 'data.rows[1].right'],
  ]);
});
