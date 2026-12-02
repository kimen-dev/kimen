import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { buildSync } from 'esbuild';
import { expect, it } from 'vitest';

import { nativeRoot } from './shared-logic.mjs';

const require = createRequire(import.meta.url);
const disclosure = "export { KiDetails } from '@kimen/react-native/ki-details';";
const stepper = "export { KiStepper } from '@kimen/react-native/ki-stepper';";
const rocket = "import '@kimen/react-native/icons/rocket';";
const names = ['chevron-down', 'chevron-up', 'check', 'circle-alert', 'rocket', 'calendar'];

function registrations(entries) {
  const { outputFiles } = buildSync({
    absWorkingDir: nativeRoot,
    stdin: {
      resolveDir: nativeRoot,
      contents: `
        ${entries}
        import { getIcon } from './dist/shared/icon-registry.js';
        export const registered = ${JSON.stringify(names)}.map(getIcon);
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
  return names.filter((_, index) => typeof module.exports.registered[index] === 'string');
}

it.each([
  ['Details', disclosure, ['chevron-down', 'chevron-up']],
  ['Stepper', stepper, ['chevron-down', 'chevron-up', 'check', 'circle-alert']],
  [
    'combined entries and direct import',
    [disclosure, stepper, rocket].join(' '),
    names.slice(0, -1),
  ],
  ['direct import alone', rocket, ['rocket']],
])('executes a minified production consumer of %s', (_, entries, expected) => {
  expect(registrations(entries)).toEqual(expected);
});
