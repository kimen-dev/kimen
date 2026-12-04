import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it('keeps conversation history and its canonical URL policy within the measured gzip ceiling', () => {
  // The shared canonical policy and native fallback measure 11,987 B with pinned gzip. Reserve 64 B.
  const limit = 12_051;
  const { outputFiles } = bundleNativeEntry('./ki-conversation-list');
  expect(budgets['./ki-conversation-list']).toBe(limit);
  expect(measureGzipSize(outputFiles[0].contents)).toBeLessThanOrEqual(limit);
});
