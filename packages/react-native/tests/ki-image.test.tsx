// @spec:076-ki-image
// @native:ki-image
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ImageURISource } from 'react-native';
import { Platform } from 'react-native';

import { KiImage } from '@kimen/react-native/ki-image';
import { tokens } from '@kimen/react-native/theme/onmars/ki-image';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialImage } from '@kimen/react-native/theme/material3/ki-image';

import { ViewportImages } from './fixtures/viewport-images.js';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const theme = { groups: [tokens] };
const source = 'https://example.test/map.png';
const image = () =>
  first(
    screen.container.queryAll(
      ({ props }) => (props.source as ImageURISource | undefined)?.uri !== undefined,
    ),
  );
const frame = () => first(hosts('View').filter((node) => styles(node).aspectRatio !== undefined));

it('S1 S2 S6 S7 S13 reserves a frame, applies the fit and exposes one passive image', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(
    <KiImage src={source} alt="Map" fit="contain" ratio="4:3" caption={0} />,
    theme,
  );
  expect(frame().props).toMatchObject({
    accessible: false,
    focusable: false,
    screenReaderFocusable: true,
    accessibilityRole: 'image',
  });
  expect(screen.getByLabelText('Map')).toBeOnTheScreen();
  expect(screen.getByText('0')).toBeOnTheScreen();
  expect(image().props.resizeMode).toBe('contain');
  const reserved = styles(frame()).aspectRatio;
  await fireEvent(image(), 'load', { nativeEvent: { source: { width: 900, height: 300 } } });
  expect(reserved).toBe(4 / 3);
  expect(styles(frame()).aspectRatio).toBe(reserved);
});

it('S3 S4 S5 S8 refuses an unsafe source, reports attempts once and accepts replacements', async () => {
  const onKiError = jest.fn();
  const view = await renderThemed(
    <KiImage src="java\tscript:bad" alt="Map" onKiError={onKiError} />,
    theme,
  );
  expect(screen.getByLabelText('Image unavailable: Map')).toBeOnTheScreen();
  expect(onKiError).toHaveBeenCalledTimes(1);
  await view.rerender(themed(<KiImage src={source} alt="Map" onKiError={onKiError} />, theme));
  expect(onKiError).toHaveBeenCalledTimes(1);
  expect(image().props.source).toEqual({ uri: source });
  const fail = image().props.onError as () => void;
  await fireEvent(image(), 'error');
  fail();
  expect(onKiError).toHaveBeenCalledTimes(2);
  expect(screen.getByLabelText('Image unavailable: Map')).toBeOnTheScreen();
  await view.rerender(
    themed(<KiImage src={source + '?fresh'} alt="Replacement" onKiError={onKiError} />, theme),
  );
  fail();
  expect(onKiError).toHaveBeenCalledTimes(2);
  expect(screen.getByLabelText('Replacement')).toBeOnTheScreen();
});

it('S9 S10 S11 S12 has a themed fallback and keeps decorative content silent', async () => {
  const view = await renderThemed(<KiImage src={source} alt=" " />, theme);
  expect(screen.getByLabelText('Image unavailable')).toBeOnTheScreen();
  expect(
    screen.container.queryAll(({ props }) =>
      Boolean((props.source as ImageURISource | undefined)?.uri),
    ),
  ).toHaveLength(0);
  const rest = styles(frame()).backgroundColor;
  await view.rerender(
    themed(<KiImage src="" decorative alt="Map" caption="Appendix" />, {
      theme: (settings) => material({ ...settings, increasedContrast: true }),
      groups: [materialImage],
      scheme: 'dark',
    }),
  );
  expect(styles(frame()).backgroundColor).not.toBe(rest);
  expect(screen.queryByRole('image')).toBeNull();
  expect(screen.getByText('Appendix')).toBeOnTheScreen();
});

it('S13 only requests frames admitted by the native list viewport and retains contain fitting', async () => {
  await renderThemed(<ViewportImages />, theme);
  const viewport = screen.getByTestId('image-viewport');
  const sourceNodes = () =>
    screen.container.queryAll(({ props }) =>
      Boolean((props.source as ImageURISource | undefined)?.uri),
    );
  expect(sourceNodes()).toHaveLength(0);
  await fireEvent(viewport, 'layout', { nativeEvent: { layout: { width: 160, height: 160 } } });
  const scroll = (y: number) =>
    fireEvent.scroll(viewport, {
      nativeEvent: {
        contentOffset: { x: 0, y },
        contentSize: { width: 160, height: 320 },
        layoutMeasurement: { width: 160, height: 160 },
        zoomScale: 1,
      },
    });
  await scroll(0);
  expect(sourceNodes().map(({ props }) => props.source)).toEqual([{ uri: source }]);
  await scroll(160);
  const portrait = first(
    sourceNodes().filter(({ props }) =>
      (props.source as ImageURISource).uri?.endsWith('/portrait.png'),
    ),
  );
  expect(portrait.props.resizeMode).toBe('contain');
  expect(styles(frame()).aspectRatio).toBe(1);
  expect(screen.getByLabelText('Portrait')).toBeOnTheScreen();
});
