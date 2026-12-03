import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { buildSync } from 'esbuild';
import { expect, it } from 'vitest';

import { nativeRoot } from './shared-logic.mjs';

const require = createRequire(import.meta.url);
const glyphs = [
  'check',
  'chevron-down',
  'chevron-left',
  'chevron-right',
  'chevron-up',
  'house',
  'minus',
  'more-horizontal',
];

function registrations(tag, beforeImport = '') {
  const { outputFiles } = buildSync({
    absWorkingDir: nativeRoot,
    stdin: {
      resolveDir: nativeRoot,
      contents: `
        ${beforeImport}
        export * from '@kimen/react-native/${tag}';
        import { getIcon } from './dist/shared/icon-registry.js';
        export const registered = ${JSON.stringify(glyphs)}.map(getIcon);
      `,
    },
    tsconfigRaw: {},
    bundle: true,
    minify: true,
    format: 'cjs',
    platform: 'neutral',
    logLevel: 'silent',
    external: ['react', 'react-native', 'react-native-svg'],
    define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
    write: false,
  });
  const module = { exports: {} };
  runInNewContext(outputFiles[0].text, {
    module,
    require: (peer) =>
      peer === 'react-native' || peer === 'react-native-svg' ? {} : require(peer),
  });
  return glyphs.filter((_, index) => typeof module.exports.registered[index] === 'string');
}

it('keeps the breadcrumb separators and overflow glyph in a production consumer', () => {
  expect(registrations('ki-breadcrumb')).toEqual([
    'chevron-left',
    'chevron-right',
    'more-horizontal',
  ]);
});

it('keeps an app-registered destination glyph in a production tab consumer', () => {
  expect(registrations('ki-mobile-nav-item', "import '@kimen/react-native/icons/house';")).toEqual([
    'house',
  ]);
});

it('keeps the carousel arrows in a production consumer', () => {
  expect(registrations('ki-carousel')).toEqual([
    'chevron-down',
    'chevron-left',
    'chevron-right',
    'chevron-up',
  ]);
});

it('keeps tree disclosure, checked and mixed glyphs in a production consumer', () => {
  expect(registrations('ki-tree-item')).toEqual([
    'check',
    'chevron-down',
    'chevron-left',
    'chevron-right',
    'minus',
  ]);
});
