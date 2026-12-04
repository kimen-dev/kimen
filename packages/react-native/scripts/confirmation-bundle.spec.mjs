import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';

import { bundleNativeEntry } from './size.mjs';

it('keeps the production Confirmation consumer under 10 KB gzip', () => {
  const [bundle] = bundleNativeEntry('./ki-confirmation').outputFiles;
  expect(gzipSync(bundle.contents, { level: 9 }).length).toBeLessThan(10_000);
});
