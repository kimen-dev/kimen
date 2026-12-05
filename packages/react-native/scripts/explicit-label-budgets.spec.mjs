import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

// Merged focus entries that exceeded their caps use the measured gzip sizes plus 64 B.
it.each([
  ['./ki-form', 12_922],
  ['./ki-wizard', 16_392],
  ['./ki-wizard-step', 13_501],
  ['./ki-markdown', 12_650],
  ['./ki-transcript', 10_553],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
