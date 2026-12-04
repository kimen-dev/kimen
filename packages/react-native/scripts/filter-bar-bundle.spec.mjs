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
