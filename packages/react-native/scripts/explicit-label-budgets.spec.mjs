import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

// Reviewed caps for the combined native entries.
it.each([
  ['./ki-form', 18_661],
  ['./ki-wizard', 26_082],
  ['./ki-wizard-step', 19_272],
  ['./ki-markdown', 13_916],
  ['./ki-transcript', 15_022],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
