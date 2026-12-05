import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

// Changed caps use the measured consumer bundle plus 64 B.
it.each([
  ['./ki-form', 13_472],
  ['./ki-wizard', 16_932],
  ['./ki-wizard-step', 14_030],
  ['./ki-calendar', 11_493],
  ['./ki-date-picker', 14_105],
])('enforces the %s consumer cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});

it('keeps decorated number formats out of the KiForm consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-form').outputFiles;
  expect(bundle.text).not.toMatch(/\b(?:currencySign|percentSign)\b/u);
});

const weekdayDataMarker = 'und-adlm';

it('retains the week-start data in the Date Picker consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-date-picker').outputFiles;
  expect(bundle.text).toContain(weekdayDataMarker);
});

it.each(['./ki-form', './ki-wizard', './ki-wizard-step'])(
  'keeps week-start data out of the %s consumer bundle',
  (entry) => {
    const [bundle] = bundleNativeEntry(entry).outputFiles;
    expect(bundle.text).not.toContain(weekdayDataMarker);
  },
);
