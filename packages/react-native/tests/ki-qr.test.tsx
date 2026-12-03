// @spec:026-ki-qr
// @native:ki-qr
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { I18nManager, Platform } from 'react-native';

import { KiQr } from '@kimen/react-native/ki-qr';
import { tokens } from '@kimen/react-native/theme/onmars/ki-qr';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialQr } from '@kimen/react-native/theme/material3/ki-qr';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const theme = { groups: [tokens] };
const modules = () => hosts('RNSVGRect').map((rect) => rect.props);
const coordinates = () => modules().map(({ matrix }) => matrix);

it('S1 S2 S3 S12 re-encodes different values and fails soft for empty and overflowing values', async () => {
  const view = await renderThemed(<KiQr value="Kimen" />, theme);
  const original = coordinates();
  expect(original.length).toBeGreaterThan(100);
  await view.rerender(themed(<KiQr value="東京 🚀" />, theme));
  expect(coordinates()).not.toEqual(original);
  for (const value of ['', 'x'.repeat(2332)]) {
    await view.rerender(themed(<KiQr value={value} />, theme));
    expect(screen.queryByRole('image')).toBeNull();
    expect(modules()).toHaveLength(0);
  }
});

it('S5 S6 S7 exposes one passive graphic with purpose or value', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const view = await renderThemed(<KiQr label="Pair your device" value="kimen" />, theme);
  const code = screen.getByLabelText('Pair your device');
  expect(code.props).toMatchObject({
    accessible: false,
    focusable: false,
    screenReaderFocusable: true,
    accessibilityRole: 'image',
  });
  await view.rerender(themed(<KiQr value="kimen" />, theme));
  expect(screen.getAllByLabelText('kimen')).toHaveLength(1);
});

it('S8 S9 S10 S11 keeps its module coordinates in RTL and applies scanner shape tokens', async () => {
  const view = await renderThemed(<KiQr value="Kimen" />, theme);
  const geometry = coordinates();
  const original = first(modules());
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await view.rerender(
    themed(<KiQr value="Kimen" />, {
      theme: material,
      scheme: 'dark',
      groups: [materialQr],
      tokens: { 'ki-qr-module-radius': 3, 'ki-qr-finder-radius': 8, 'ki-qr-size': 160 },
    }),
  );
  expect(coordinates()).toEqual(geometry);
  expect(first(modules()).rx).not.toEqual(original.rx);
  expect(styles(first(hosts('View')))).toMatchObject({
    width: 160,
    backgroundColor: materialQr.select({ scheme: 'dark' })['ki-qr-background'],
  });
});
