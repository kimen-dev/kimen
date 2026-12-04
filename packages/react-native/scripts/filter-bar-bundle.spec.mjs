import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it('keeps keyed modal bookkeeping out of the FilterBar consumer bundle', () => {
  const [bundle] = bundleNativeEntry('./ki-filter-bar').outputFiles;
  const [dialog] = bundleNativeEntry('./ki-dialog').outputFiles;
  expect(dialog.text).toContain('.retained');
  expect(bundle.text).not.toContain('.retained');
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(budgets['./ki-filter-bar']);
});

function bundlesInlineLabel(metafile) {
  return Object.values(metafile.outputs)
    .flatMap(({ inputs }) => Object.entries(inputs))
    .some(([path, { bytesInOutput }]) => {
      if (!path.startsWith('dist/') || bytesInOutput === 0) return false;
      const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
      return source.includes('// src/inline-label.ts\n');
    });
}

it('keeps authored chip name traversal out of the production FilterBar consumer', () => {
  const {
    metafile,
    outputFiles: [bundle],
  } = bundleNativeEntry('./ki-filter-bar', { metafile: true });
  const chip = bundleNativeEntry('./ki-chip', { metafile: true });
  expect(bundlesInlineLabel(chip.metafile)).toBe(true);
  expect(bundlesInlineLabel(metafile)).toBe(false);
  // The text-only chip path with the train's modal and contrast code measures 10,243 B.
  const limit = 10_307;
  expect(budgets['./ki-filter-bar']).toBe(limit);
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
});
