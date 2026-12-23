import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it('keeps conversation history and its canonical URL policy within the measured gzip ceiling', () => {
  // The complete history consumer measures 20,465 B with pinned gzip. Reserve 64 B.
  const limit = 20_529;
  const { outputFiles } = bundleNativeEntry('./ki-conversation-list');
  expect(budgets['./ki-conversation-list']).toBe(limit);
  expect(measureGzipSize(outputFiles[0].contents)).toBeLessThanOrEqual(limit);
});
