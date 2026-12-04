import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';

import { bundleNativeEntry } from './size.mjs';

it('keeps keyed modal bookkeeping out of the FilterBar consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-filter-bar').outputFiles;
  expect(gzipSync(bundle.contents, { level: 9 }).length).toBeLessThanOrEqual(9_950);
});
