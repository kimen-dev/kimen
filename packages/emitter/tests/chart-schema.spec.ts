import { catalogData, validateUiSpec } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { normalizeEmission, uiSpecJsonSchema } from '../src/index.js';

it('keeps strict chart channels closed and transports inline records as JSON', () => {
  const result = uiSpecJsonSchema(catalogData, {
    components: ['ki-chart'],
    target: 'openai-strict',
  });
  expect(result.ok).toBe(true);
  expect(JSON.stringify(result)).toContain('JSON-encoded object with inline rows');
  const emission = normalizeEmission({
    version: 1,
    root: {
      component: 'ki-chart',
      props: {
        type: 'bar',
        heading: 'Runs',
        description: 'Thursday led.',
        data: '{"rows":[{"day":"Thu","value":12}]}',
        x: { field: 'day', type: 'ordinal', title: null, aggregate: null, zero: null },
        y: {
          field: 'value',
          type: 'quantitative',
          title: null,
          aggregate: null,
          zero: null,
          format: { style: 'decimal', unit: null },
        },
      },
    },
  });
  expect(validateUiSpec(emission).ok).toBe(true);
});
