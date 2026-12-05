// @native:ki-icon
// @spec:069-ki-icon
import { AuthoredField, renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { execFileSync } from 'node:child_process';
import { KiIcon } from '@kimen/react-native/ki-icon';
import { KiButton } from '@kimen/react-native/ki-button';
import '@kimen/react-native/icons/x';
import '@kimen/react-native/icons/circle';
import { renderThemed, themed, hosts, paint, svgHost } from './support.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';

it('S1 changes actual geometry when the registered name changes', async () => {
  const view = await renderThemed(<KiIcon name="x" label="Close" />);
  expect(hosts('RNSVGPath').length).toBeGreaterThan(0);
  await view.rerender(themed(<KiIcon name="circle" label="Ring" />));
  expect(hosts('RNSVGCircle')).toHaveLength(1);
  expect(hosts('RNSVGPath')).toHaveLength(0);
});

it('S2 S3 static meaningful artwork has a name and decorative artwork stays hidden', async () => {
  await renderThemed(
    <>
      <KiIcon name="x" label="Close" />
      <KiIcon name="circle" />
    </>,
  );
  expect(screen.getAllByRole('image')).toHaveLength(1);
  expect(screen.getByRole('image', { name: 'Close' }).props.focusable).toBe(false);
});

it('S5 S15 a themed native parent controls the glyph size and ink and the theme controls stroke', async () => {
  await renderThemed(
    <KiButton variant="primary" start={<KiIcon name="circle" />}>
      Close
    </KiButton>,
    {
      tokens: {
        'ki-button-md-icon-size': 28,
        'ki-button-primary-neutral-rest-fg': '#ff00ff',
        'ki-icon-stroke-width': 3,
      },
    },
  );
  expect(svgHost().props.bbWidth).toBe(28);
  expect(
    hosts('RNSVGGroup').some(
      (node) => paint(node.props.stroke) === paint('#ff00ff') && node.props.strokeWidth === 3,
    ),
  ).toBe(true);
});

it('S7 an unknown name has no accessible image or SVG asset', async () => {
  const request = jest
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('Unexpected request'));
  await renderThemed(<KiIcon name="kimen-missing" label="Missing" />);
  expect(screen.queryByRole('image')).toBeNull();
  expect(hosts('RNSVGPath')).toHaveLength(0);
  expect(hosts('RNSVGCircle')).toHaveLength(0);
  expect(request).not.toHaveBeenCalled();
});

it('S9 registered geometry is stable across scheme, contrast, transparency and motion preferences', async () => {
  const view = await renderThemed(<KiIcon name="x" label="Close" />);
  const path = hosts('RNSVGPath').map(({ props }) => props.d);
  await view.rerender(
    themed(<KiIcon name="x" label="Close" />, {
      theme: (options) =>
        selectNativeTheme({
          ...options,
          scheme: 'dark',
          increasedContrast: true,
          reducedTransparency: true,
          reducedMotion: true,
        }),
    }),
  );
  expect(hosts('RNSVGPath').map(({ props }) => props.d)).toEqual(path);
});

it('S10 a production consumer bundle contains just its selected glyph registration', () => {
  const output = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
    import {buildSync} from 'esbuild';
    import {gzipSync} from 'node:zlib';
    const result = buildSync({
      stdin:{contents:"import '@kimen/react-native/icons/x'; export {KiIcon} from '@kimen/react-native/ki-icon';",resolveDir:process.cwd()},
      bundle:true,format:'esm',write:false,metafile:true,minify:true,external:['react','react-native','react-native-svg']
    });
    const glyph = buildSync({
      stdin:{contents:"import '@kimen/react-native/icons/x';",resolveDir:process.cwd()},
      bundle:true,format:'esm',write:false,minify:true
    });
    console.log(JSON.stringify({inputs:Object.keys(result.metafile.inputs), bytes:gzipSync(glyph.outputFiles[0].contents,{level:9}).length}));
  `,
    ],
    { encoding: 'utf8' },
  );
  const { inputs, bytes } = JSON.parse(output) as { inputs: string[]; bytes: number };
  expect(bytes).toBeGreaterThan(0);
  expect(bytes).toBeLessThanOrEqual(200);
  expect(inputs.filter((path) => path.includes('/icons/'))).toEqual(['dist/icons/x.js']);
});

it('S4 submits the named field beside a passive icon as the only form value', async () => {
  const { form, onKiSubmit } = await renderAuthoredForm(
    <>
      <KiIcon name="circle" label="Status indicator" />
      <AuthoredField name="status" value="ready" />
    </>,
    'ki-icon',
  );
  expect(screen.getByLabelText('Status indicator')).toBeOnTheScreen();
  expect(await form.getFormData()).toEqual([['status', 'ready']]);
  await fireEvent(screen.getByLabelText('status'), 'submitEditing');
  expect(onKiSubmit.mock.calls).toEqual([[{ values: { status: 'ready' } }]]);
});
