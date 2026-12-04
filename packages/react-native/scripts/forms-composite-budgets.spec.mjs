import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

it('enforces the KiForm consumer cap', () => {
  // The composed option and chip names bring the consumer to 12,859 B gzip plus 64 B.
  expect(budgets['./ki-form']).toBe(12_923);
});

it('keeps decorated number formats out of the KiForm consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-form').outputFiles;
  expect(bundle.text).not.toMatch(/\b(?:currencySign|percentSign)\b/u);
});
