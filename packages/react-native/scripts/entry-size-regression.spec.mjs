import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { measureNativeSplit } from './size.mjs';

it.each([
  'ki-toolbar',
  'ki-user-menu',
  'ki-wizard',
  'ki-wizard-step',
  'ki-markdown',
  'ki-prompt-input',
  'ki-conversation-list',
])('keeps the initial production %s entry below 10,000 B gzip', (tag) => {
  const entry = `./${tag}`;
  expect(measureNativeSplit(entry).initial).toBeLessThan(10_000);
  const bundledZlib = (contents) => gzipSync(contents, { level: 9 }).length;
  expect(measureNativeSplit(entry, bundledZlib).initial).toBeLessThan(10_000);
});
