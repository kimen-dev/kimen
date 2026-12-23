import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { measureGzipSize, measureNativeSplit } from './size.mjs';

it.each([
  'ki-toolbar',
  'ki-user-menu',
  'ki-wizard',
  'ki-wizard-step',
  'ki-markdown',
  'ki-prompt-input',
  'ki-conversation-list',
  // The 0.15 native design fixes bring the largest of these, ki-user-menu, to 10,544 B.
])('keeps the initial production %s entry below 10,752 B gzip', (tag) => {
  const entry = `./${tag}`;
  expect(measureNativeSplit(entry).initial).toBeLessThan(10_752);
  const bundledZlib = (contents) => gzipSync(contents, { level: 9 }).length;
  expect(measureNativeSplit(entry, bundledZlib).initial).toBeLessThan(10_752);
});

it.each([
  ['ki-toolbar', 'toolbar-overflow'],
  ['ki-conversation-list', 'conversation-history-body'],
  ['ki-menu', 'composite-sheet-window'],
  ['ki-filter-bar', 'filter-applied'],
  ['ki-confirmation', 'confirmation-actions'],
  ['ki-combobox', 'combobox-picker'],
])('keeps startup headroom for %s with %s deferred', (tag, chunk) => {
  const bundledZlib = (contents) => gzipSync(contents, { level: 9 }).length;
  for (const compress of [measureGzipSize, bundledZlib]) {
    const split = measureNativeSplit(`./${tag}`, compress);
    // The 0.15 component review brings ki-combobox to 10,676 B; 64 B above it.
    expect(split.initial).toBeLessThanOrEqual(tag === 'ki-combobox' ? 10_740 : 10_575);
    expect(split.deferred).toHaveProperty(chunk);
  }
});
