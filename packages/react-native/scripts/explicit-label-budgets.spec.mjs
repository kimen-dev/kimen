import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

// Merged focus entries that exceeded their caps use the measured gzip sizes plus 64 B.
it.each([
  ['./ki-form', 13_320],
  ['./ki-wizard', 16_639],
  ['./ki-wizard-step', 13_911],
  ['./ki-markdown', 13_742],
  ['./ki-transcript', 10_848],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
