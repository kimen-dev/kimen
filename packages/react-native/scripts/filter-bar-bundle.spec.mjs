import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';

import { bundleNativeEntry } from './size.mjs';

it('keeps the production FilterBar consumer below 10 KB gzip', () => {
  const [bundle] = bundleNativeEntry('./ki-filter-bar').outputFiles;
  expect(gzipSync(bundle.contents, { level: 9 }).length).toBeLessThan(10_000);
});
