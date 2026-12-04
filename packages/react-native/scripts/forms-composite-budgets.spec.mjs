import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

it('enforces the KiForm consumer cap', () => {
  // The schema supplies labels to the shared picker. 12,037 B gzip plus 64 B.
  expect(budgets['./ki-form']).toBe(12_101);
});

it('keeps decorated number formats out of the KiForm consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-form').outputFiles;
  expect(bundle.text).not.toMatch(/\b(?:currencySign|percentSign)\b/u);
});
