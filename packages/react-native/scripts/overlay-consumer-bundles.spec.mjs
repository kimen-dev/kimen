import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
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
  ['./ki-drawer', 3_793],
  ['./ki-popover', 5_594],
])('keeps the production %s bundle within 2 B of its main footprint', (entry, mainGzip) => {
  const { contents } = bundleNativeEntry(entry).outputFiles[0];
  expect(gzipSync(contents, { level: 9 }).length).toBeLessThanOrEqual(mainGzip + 2);
});
