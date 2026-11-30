import { validateUiSpec } from '@kimen/catalog';
import { expect, it } from 'vitest';
import { describeComponent, descriptionText } from '../src/catalog-answers.js';

it('describes chart inputs and exposes catalog validation for both elements', () => {
  const chart = describeComponent('ki-chart');
  const sparkline = describeComponent('ki-sparkline');
  expect(chart?.props['x']?.structured).toBe('chart-channel');
  expect(sparkline?.props['values']?.structured).toBe('sparkline-values');
  if (!chart) throw new Error('Chart description missing');
  expect(descriptionText(chart)).toContain('chart-data');
  expect(
    validateUiSpec({
      version: 1,
      root: {
        component: 'ki-sparkline',
        props: {
          heading: 'Weekly runs',
          description: 'Runs rose.',
          values: [1, 3, 5],
        },
      },
    }).ok,
  ).toBe(true);
  expect(
    validateUiSpec({
      version: 1,
      root: { component: 'ki-sparkline', props: { heading: 'Weekly runs', values: [1, 3, 5] } },
    }).ok,
  ).toBe(false);
});
