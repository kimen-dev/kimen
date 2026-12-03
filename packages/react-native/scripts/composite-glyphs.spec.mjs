import { buildSync } from 'esbuild';
import { expect, it } from 'vitest';
import { nativeRoot } from './shared-logic.mjs';

it('retains the composite marks in a minified package consumer', () => {
  const result = buildSync({
    stdin: {
      contents: [
        "export { KiMenuItem } from '@kimen/react-native/ki-menu-item';",
        "export { KiFabMenu } from '@kimen/react-native/ki-fab-menu';",
        "export { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';",
        "export { KiShowMore } from '@kimen/react-native/ki-show-more';",
      ].join('\n'),
      resolveDir: nativeRoot,
    },
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'neutral',
    write: false,
    external: ['react', 'react-native', 'react-native-svg'],
    define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
  });
  const output = result.outputFiles[0].text;
  expect(output).toContain('M20 6 9 17l-5-5');
  expect(output).toContain('M18 6 6 18');
  expect(output).toContain('M5 12h14');
  expect(output).toContain('m6 9 6 6 6-6');
  expect(output).toContain('m18 15-6-6-6 6');
  expect(output).toContain('M10.268 21a2 2 0 0 0 3.464 0');
  expect(output).toContain('M12 8V4H8');
});
