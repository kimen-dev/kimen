import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import budgets from '../size-budgets.json' with { type: 'json' };
import { bundleNativeEntry } from './size.mjs';

it('S14 only bundles the single-surface contrast path for the FAB menu', () => {
  const { metafile } = bundleNativeEntry('./ki-fab-menu', { metafile: true });
  const contrastBytes = Object.values(metafile.outputs)
    .flatMap(({ inputs }) => Object.entries(inputs))
    .filter(([path]) => {
      if (!path.startsWith('dist/')) return false;
      const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
      return /^\/\/ src\/form-contrast\.ts$/mu.test(source);
    })
    .reduce((total, [, { bytesInOutput }]) => total + bytesInOutput, 0);
  expect(contrastBytes).toBeGreaterThan(0);
  expect(contrastBytes).toBeLessThanOrEqual(750);
});

it.each(['./ki-dialog', './ki-drawer', './ki-popover', './ki-toast', './ki-tooltip'])(
  'keeps FAB presentation and entry observation out of the %s production bundle',
  (entry) => {
    const bundle = bundleNativeEntry(entry).outputFiles[0].text;
    expect(bundle).not.toContain('onPresentationChange');
    expect(bundle).not.toContain('.cancel()');
  },
);

it.each([
  ['./ki-drawer', 3_793 + 2],
  // Opener anchoring measures 7,183 B for FAB menu and 5,608 B for Popover with bundled zlib.
  // Each size budget includes 64 B above that measurement.
  ['./ki-popover', budgets['./ki-popover']],
])('keeps the production %s bundle within its approved footprint', (entry, cap) => {
  const { contents } = bundleNativeEntry(entry).outputFiles[0];
  expect(gzipSync(contents, { level: 9 }).length).toBeLessThanOrEqual(cap);
});
