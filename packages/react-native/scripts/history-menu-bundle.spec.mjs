import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';

it('keeps the production history consumer with its native menu below 10 kB gzip', () => {
  const { outputFiles } = bundleNativeEntry('./ki-conversation-list');
  expect(gzipSync(outputFiles[0].contents, { level: 9 }).length).toBeLessThan(10_000);
});
