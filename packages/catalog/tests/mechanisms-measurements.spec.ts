// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';
import { validateSceneSpec } from '../src/animation.js';

it('S17 rejects signed limit labels and values beyond the supported precision in the catalog', () => {
  expect(
    validateSceneSpec({
      type: 'what-if',
      data: {
        input: 'Traffic',
        ticks: ['×1', '×2', '×3'],
        outputs: [
          { label: 'Before', limit: 'Limit - 80%', value: 80.001 },
          { label: 'After', limit: 'Limit 80%', value: 79.999 },
        ],
      },
      say: ['Start', 'Double', 'Limit', 'Recover'],
    }),
  ).toEqual({
    ok: false,
    warnings: [],
    errors: [
      'data.outputs[0].limit must state one integer percentage from 1% to 99%',
      'data.outputs[0].value must have at most two decimal places',
      'data.outputs[1].value must have at most two decimal places',
    ],
  });
});

it('S31 rejects signed rates in the catalog', () => {
  expect(
    validateSceneSpec({
      type: 'stock-flow',
      data: {
        inflow: 'In: 10 a minute',
        outflow: 'Out: - 6 a minute',
        outflowAfter: 'Out: 14 a minute',
        level: 'In queue: {n}',
      },
      say: ['Fill', 'Grow', 'Drain'],
    }),
  ).toEqual({
    ok: false,
    warnings: [],
    errors: ['data.outflow must state one nonnegative integer rate and its unit'],
  });
});
