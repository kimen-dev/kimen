import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

it('keeps the production FilterBar consumer below 10 KB gzip', () => {
  const [bundle] = bundleNativeEntry('./ki-filter-bar').outputFiles;
  expect(gzipSync(bundle.contents, { level: 9 }).length).toBeLessThan(10_000);
  // The text-only applied chip path measures 9,743 B gzip plus 64 B of headroom.
  expect(budgets['./ki-filter-bar']).toBeLessThan(10_000);
});
