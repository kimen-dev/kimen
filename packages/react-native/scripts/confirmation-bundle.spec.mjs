import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it('keeps the production Confirmation consumer within the native theme train cap', () => {
  const [bundle] = bundleNativeEntry('./ki-confirmation').outputFiles;
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(budgets['./ki-confirmation']);
});
