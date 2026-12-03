import { buildSync } from 'esbuild';
import { expect, it } from 'vitest';
import { nativeRoot } from './shared-logic.mjs';

it('retains the alert glyphs and a separately registered glyph in production bundles', () => {
  const result = buildSync({
    stdin: {
      contents:
        "import '@kimen/react-native/icons/x'; export { KiAlert } from '@kimen/react-native/ki-alert';",
      resolveDir: nativeRoot,
    },
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'neutral',
    write: false,
    external: ['react', 'react-native', 'react-native-svg'],
  });
  const output = result.outputFiles[0].text;
  expect(output).toContain('M18 6 6 18');
  expect(output).toContain('M12 16h.01');
});
