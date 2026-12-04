import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it('keeps keyed modal bookkeeping out of the FilterBar consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-filter-bar').outputFiles;
  const [dialog] = bundleNativeEntry('./ki-dialog').outputFiles;
  expect(dialog.text).toContain('.retained');
  expect(bundle.text).not.toContain('.retained');
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(budgets['./ki-filter-bar']);
});

it('keeps authored chip name traversal out of the production FilterBar consumer', () => {
  const [bundle] = bundleNativeEntry('./ki-filter-bar').outputFiles;
  const [chip] = bundleNativeEntry('./ki-chip').outputFiles;
  expect(chip.text).toContain('aria-labelledby');
  expect(bundle.text).not.toContain('aria-labelledby');
  // The text-only chip path with the train's modal and contrast code measures 10,243 B.
  const limit = 10_307;
  expect(budgets['./ki-filter-bar']).toBe(limit);
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
});
