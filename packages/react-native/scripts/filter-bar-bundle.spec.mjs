import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry, measureGzipSize } from './size.mjs';

function bundlesSource(metafile, sourcePath) {
  return Object.values(metafile.outputs)
    .flatMap(({ inputs }) => Object.entries(inputs))
    .some(([path, { bytesInOutput }]) => {
      if (!path.startsWith('dist/') || bytesInOutput === 0) return false;
      const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
      return source.includes(`// src/${sourcePath}\n`);
    });
}

it('keeps keyed modal bookkeeping out of the FilterBar consumer bundle', () => {
  const {
    metafile,
    outputFiles: [bundle],
  } = bundleNativeEntry('./ki-filter-bar', { metafile: true });
  const dialog = bundleNativeEntry('./ki-dialog', { metafile: true });
  expect(bundlesSource(dialog.metafile, 'overlay-keyed-modal.tsx')).toBe(true);
  expect(bundlesSource(metafile, 'overlay-keyed-modal.tsx')).toBe(false);
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(budgets['./ki-filter-bar']);
});

it('keeps authored chip name traversal out of the production FilterBar consumer', () => {
  const {
    metafile,
    outputFiles: [bundle],
  } = bundleNativeEntry('./ki-filter-bar', { metafile: true });
  const chip = bundleNativeEntry('./ki-chip', { metafile: true });
  expect(bundlesSource(chip.metafile, 'inline-label.ts')).toBe(true);
  expect(bundlesSource(metafile, 'inline-label.ts')).toBe(false);
  // The text-only chip path with the train's modal and contrast code measures 10,243 B.
  const limit = 10_307;
  expect(budgets['./ki-filter-bar']).toBe(limit);
  expect(measureGzipSize(bundle.contents)).toBeLessThanOrEqual(limit);
});
