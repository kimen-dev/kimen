// @spec:311-native-genui-consumer-entries
import { buildSync } from 'esbuild';
import { expect, it } from 'vitest';
import { nativeRoot } from './shared-logic.mjs';

it('S9 bundles the registered consumer view without other native views', () => {
  const bundle = buildSync({
    absWorkingDir: nativeRoot,
    bundle: true,
    external: ['react', 'react-native', 'react-native-svg'],
    format: 'esm',
    jsx: 'automatic',
    metafile: true,
    minify: true,
    platform: 'neutral',
    stdin: {
      contents: "export { DeliverySurface } from './tests/fixtures/genui-consumer.tsx';",
      resolveDir: nativeRoot,
    },
    tsconfigRaw: {},
    write: false,
  });
  const [output] = bundle.outputFiles;
  expect(output.text).toContain('delivery-native-view');
  expect(output.text).not.toContain('pickup-native-view');
  expect(Object.keys(bundle.metafile.inputs)).not.toContain('dist/genui/all.js');
  expect(Object.keys(bundle.metafile.inputs).filter((file) => /^dist\/ki-/u.test(file))).toEqual(
    [],
  );
});
