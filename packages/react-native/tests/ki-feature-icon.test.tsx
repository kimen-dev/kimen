// @native:ki-feature-icon
// @spec:090-ki-feature-icon
import { expect, it, jest } from '@jest/globals';
import { isHiddenFromAccessibility, screen } from '@testing-library/react-native';
import { Animated, I18nManager, Text, View } from 'react-native';
import { KiFeatureIcon } from '@kimen/react-native/ki-feature-icon';
import type { KiFeatureIconProps } from '@kimen/react-native/ki-feature-icon';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/shield';
import type { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens } from '@kimen/react-native/theme/onmars/ki-feature-icon';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialFeature } from '@kimen/react-native/theme/material3/ki-feature-icon';
import { tokens as materialIcon } from '@kimen/react-native/theme/material3/ki-icon';
import { first, hosts, paint, renderThemed, styles, svgHost, themed } from './support.js';

const view = (props: KiFeatureIconProps = {}) => (
  <View>
    <KiFeatureIcon {...props}>
      <KiIcon name="shield" label="Shield" />
    </KiFeatureIcon>
    <Text accessibilityRole="header">Security</Text>
  </View>
);
const options = { groups: [tokens, icon], scheme: 'light' as const };
const tile = () => first(hosts('View').filter((node) => styles(node).justifyContent === 'center'));

it('S1 S2 S3 S4 S5 S6 centers a hidden glyph at half the selected decorative size', async () => {
  const screenView = await renderThemed(view(), options);
  expect(screen.getByRole('header', { name: 'Security' })).toBeOnTheScreen();
  expect(screen.queryByRole('image')).toBeNull();
  expect(isHiddenFromAccessibility(tile())).toBe(true);
  expect(tile().props.focusable).toBe(false);
  expect(styles(tile())).toMatchObject({ width: 40, height: 40, alignItems: 'center' });
  expect(svgHost().props.bbWidth).toBe(20);
  for (const [size, extent] of [
    ['xs', 24],
    ['sm', 32],
    ['md', 40],
    ['lg', 48],
    ['xl', 64],
  ] as const) {
    await screenView.rerender(themed(view({ size }), options));
    expect(styles(tile())).toMatchObject({ width: extent, height: extent });
    expect(svgHost().props.bbWidth).toBe(extent / 2);
  }
  await screenView.rerender(
    themed(view({ size: 'invalid' as 'md', tone: 'invalid' as 'neutral' }), options),
  );
  expect(styles(tile())).toMatchObject({
    width: 40,
    borderRadius: tokens.select({})['ki-feature-icon-radius'],
    backgroundColor: tokens.select({})['ki-feature-icon-bg'],
  });
  await screenView.rerender(themed(view({ shape: 'circle' }), options));
  expect(styles(tile())).toMatchObject({
    width: 40,
    borderRadius: tokens.select({})['ki-feature-icon-circle-radius'],
  });
});

it('S7 S8 S9 S10 S11 S12 uses paired colors, explicit size and centered RTL layout in native contrast settings', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const timing = jest.spyOn(Animated, 'timing');
  const branded = {
    theme: (settings?: Parameters<typeof selectNativeTheme>[0]) =>
      material({ ...settings, increasedContrast: true, reducedMotion: true }),
    groups: [materialFeature, materialIcon],
    density: 'touch' as const,
    tokens: {
      'ki-feature-icon-info-fg': '#997600',
      'ki-feature-icon-info-bg': '#eeddcc',
      'ki-feature-icon-sm-radius': 7,
    },
  };
  const screenView = await renderThemed(view({ size: 'sm' }), branded);
  await screenView.rerender(themed(view({ size: 'sm', tone: 'info' }), branded));
  expect(styles(tile())).toMatchObject({
    direction: 'rtl',
    width: 32,
    height: 32,
    borderRadius: 7,
    borderColor: '#997600',
    backgroundColor: '#eeddcc',
  });
  expect(styles(tile()).borderWidth).toBeGreaterThan(0);
  expect(paint(first(hosts('RNSVGGroup')).props.stroke)).toBe(paint('#997600'));
  expect(svgHost().props.bbWidth).toBe(16);
  expect(timing).not.toHaveBeenCalled();
  await screenView.rerender(
    themed(view(), {
      ...options,
      tokens: {
        'ki-feature-icon-bg-image': {
          angle: 90,
          stops: [
            { offset: 0, color: '#112233' },
            { offset: 1, color: '#445566' },
          ],
        },
      },
    }),
  );
  expect(styles(tile()).experimental_backgroundImage).toEqual([
    expect.objectContaining({ type: 'linear-gradient', direction: '90deg' }),
  ]);
});
