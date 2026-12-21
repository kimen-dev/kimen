import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

// Reviewed caps for the combined native entries.
it.each([
  ['./ki-form', 18_661],
  ['./ki-wizard', 26_434],
  ['./ki-wizard-step', 19_272],
  ['./ki-markdown', 15_493],
  ['./ki-transcript', 16_495],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
