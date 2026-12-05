import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

it.each([
  ['./ki-form', 12_373],
  ['./ki-wizard', 15_751],
  ['./ki-wizard-step', 12_944],
  ['./ki-markdown', 12_272],
  ['./ki-transcript', 10_084],
  ['./ki-conversation-list', 10_082],
  ['./ki-toolbar', 12_306],
  ['./ki-user-menu', 11_414],
])('keeps the production %s consumer within the main-branch cap', (entry, limit) => {
  const [bundle] = bundleNativeEntry(entry).outputFiles;
  expect(gzipSync(bundle.contents, { level: 9 }).length).toBeLessThanOrEqual(limit);
  expect(budgets[entry]).toBeLessThanOrEqual(limit);
});
