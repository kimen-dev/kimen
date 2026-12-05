// @spec:311-native-genui-consumer-entries
import { rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { buildSync } from 'esbuild';
import type { ComponentType } from 'react';

it('S9 runs the emitted app with only the registered consumer view', async () => {
  const root = resolve(__dirname, '..');
  const bundle = buildSync({
    absWorkingDir: root,
    bundle: true,
    external: ['react', 'react-native', 'react-native-svg'],
    format: 'cjs',
    jsx: 'automatic',
    metafile: true,
    minify: true,
    platform: 'neutral',
    stdin: {
      contents: "export { DeliverySurface } from './tests/fixtures/genui-consumer.tsx';",
      resolveDir: root,
    },
    tsconfigRaw: {},
    write: false,
  });
  const [output] = bundle.outputFiles;
  if (!output) throw new Error('Missing emitted consumer app.');
  const inputs = Object.keys(bundle.metafile.inputs);
  expect(output.text).toContain('delivery-native-view');
  expect(output.text).not.toContain('pickup-native-view');
  expect(inputs).toContain('dist/genui.js');
  expect(inputs).not.toContain('dist/genui/all.js');
  expect(inputs.filter((file) => file.startsWith("dist/ki-"))).toEqual([]);

  const file = join(root, 'dist', 'genui-consumer-test.cjs');
  writeFileSync(file, output.contents, { flag: 'wx' });
  try {
    const { DeliverySurface } = jest.requireActual<{
      DeliverySurface: ComponentType<{ spec: unknown }>;
    }>('../dist/genui-consumer-test.cjs');
    await render(
      <DeliverySurface
        spec={{
          version: 1,
          root: { component: 'example-delivery-card', props: { heading: 'Delivery window' } },
        }}
      />,
    );
    expect(screen.getByTestId('delivery-native-view')).toBeVisible();
    expect(screen.getByRole('header', { name: 'Delivery window' })).toBeVisible();
  } finally {
    rmSync(file);
  }
});
