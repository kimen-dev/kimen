import { readFileSync } from 'node:fs';

import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { buildSync } from 'esbuild';
import { expect, it } from 'vitest';
import { nativeRoot } from './shared-logic.mjs';
import { bundleNativeEntry } from './size.mjs';

const require = createRequire(import.meta.url);
const glyphs = ['ellipsis', 'chevrons-up-down', 'log-out', 'monitor', 'moon', 'sun', 'user'];

it('keeps toolbar and account glyphs when a production consumer imports both entries', () => {
  const { outputFiles } = buildSync({
    stdin: {
      contents: [
        "export { KiToolbar } from '@kimen/react-native/ki-toolbar';",
        "export { KiUserMenu } from '@kimen/react-native/ki-user-menu';",
        "import { getIcon } from './dist/shared/icon-registry.js';",
        `export const registered = ${JSON.stringify(glyphs)}.map(getIcon);`,
      ].join('\n'),
      resolveDir: nativeRoot,
    },
    tsconfigRaw: {},
    bundle: true,
    minify: true,
    format: 'cjs',
    platform: 'neutral',
    write: false,
    external: ['react', 'react-native', 'react-native-svg'],
    define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
  });

  const module = { exports: {} };
  runInNewContext(outputFiles[0].text, {
    module,
    require: (peer) => {
      if (peer === 'react-native') return { StyleSheet: { create: (styles) => styles } };
      return peer === 'react-native-svg' ? {} : require(peer);
    },
  });
  const retained = glyphs.filter(
    (_, index) => typeof module.exports.registered[index] === 'string',
  );
  expect(retained).toEqual(glyphs);
});

it.each(['./ki-toolbar', './ki-user-menu'])(
  'keeps the public grouped menu trigger out of %s',
  (entry) => {
    const { metafile } = bundleNativeEntry(entry, { metafile: true });
    const chunks = Object.values(metafile.outputs)
      .flatMap(({ inputs }) => Object.entries(inputs))
      .filter(([path, { bytesInOutput }]) => path.startsWith('dist/') && bytesInOutput > 0)
      .map(([path]) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
    const leaked = chunks.flatMap(
      (source) =>
        source.match(/^\/\/ src\/(?:grouped-overlay-trigger|grouped-anchor)\.tsx?$/gmu) ?? [],
    );
    expect(leaked).toEqual([]);
  },
);
