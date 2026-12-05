import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

it('enforces the KiForm consumer cap', () => {
  // Committed native measurement and authored field support, measured + 64 B.
  expect(budgets['./ki-form']).toBe(13_053);
});

it('keeps decorated number formats out of the KiForm consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-form').outputFiles;
  expect(bundle.text).not.toMatch(/\b(?:currencySign|percentSign)\b/u);
});
