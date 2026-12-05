import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it.each([
  ['./ki-form', 13_320],
  ['./ki-wizard', 16_639],
  ['./ki-wizard-step', 13_911],
  ['./ki-markdown', 12_650],
  ['./ki-transcript', 10_811],
])('keeps the production %s consumer within the reviewed train cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBe(limit);
});
