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
  // The 0.12 locale registry (#863) brings the largest, ki-user-menu, to 10,493 B.
])('keeps the initial production %s entry below 10,560 B gzip', (tag) => {
  const entry = `./${tag}`;
  expect(measureNativeSplit(entry).initial).toBeLessThan(10_560);
  const bundledZlib = (contents) => gzipSync(contents, { level: 9 }).length;
  expect(measureNativeSplit(entry, bundledZlib).initial).toBeLessThan(10_560);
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
    expect(split.initial).toBeLessThanOrEqual(10_090);
    expect(split.deferred).toHaveProperty(chunk);
  }
});
