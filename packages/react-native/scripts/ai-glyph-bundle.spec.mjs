import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';

it('includes the copy feedback glyphs while preserving per-glyph imports', () => {
  const bundle = bundleNativeEntry('./ki-copy-button', { metafile: true });
  const glyphs = Object.keys(bundle.metafile.inputs)
    .filter((name) => name.startsWith('dist/icons/'))
    .sort();
  expect(glyphs).toEqual([
    'dist/icons/check.js',
    'dist/icons/circle-alert.js',
    'dist/icons/copy.js',
  ]);
  expect(bundle.outputFiles[0].text).toContain('kimen.icon-registry.v1');
  expect(bundle.outputFiles[0].text).toContain('M4 16c-1.1');
});
