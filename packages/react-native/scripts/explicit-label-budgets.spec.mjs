import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it.each([
  ['./ki-form', 12_723],
  ['./ki-wizard', 16_333],
  ['./ki-wizard-step', 13_314],
  ['./ki-markdown', 12_885],
  ['./ki-transcript', 10_900],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
