import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

// Changed caps use the measured consumer bundle plus 64 B.
it.each([
  ['./ki-form', 13_472],
  ['./ki-wizard', 16_932],
  ['./ki-wizard-step', 14_030],
  ['./ki-markdown', 12_650],
  ['./ki-transcript', 13_297],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
