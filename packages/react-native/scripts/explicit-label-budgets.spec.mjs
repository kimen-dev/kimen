import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

// Reviewed caps for the combined native entries.
it.each([
  ['./ki-form', 16_794],
  ['./ki-wizard', 20_647],
  ['./ki-wizard-step', 17_403],
  ['./ki-markdown', 13_819],
  ['./ki-transcript', 14_413],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
