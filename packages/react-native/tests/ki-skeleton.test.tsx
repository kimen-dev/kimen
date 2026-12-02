// @native:ki-skeleton
// @spec:084-ki-skeleton
import { expect, it, jest } from '@jest/globals';
import { isHiddenFromAccessibility, screen } from '@testing-library/react-native';
import { Animated, I18nManager, View } from 'react-native';
import { KiSkeleton } from '@kimen/react-native/ki-skeleton';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens } from '@kimen/react-native/theme/onmars/ki-skeleton';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const options = { groups: [tokens], scheme: 'light' as const };
const layers = () =>
  hosts('View').filter((node) => typeof styles(node).backgroundColor === 'string');

it('S1 S5 S6 S10 creates shorter trailing lines at logical start and hides the shapes inside a busy region', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(
    <View accessible accessibilityLabel="Loading project" accessibilityState={{ busy: true }}>
      <KiSkeleton lines={3} animated={false} />
    </View>,
    options,
  );
  const region = screen.getByLabelText('Loading project');
  expect(region.props.accessibilityState).toMatchObject({ busy: true });
  expect(layers()).toHaveLength(3);
  const geometry = layers().map((node) => [
    styles(node).width,
    styles(node).height,
    styles(node).alignSelf,
  ]);
  expect(geometry).toEqual([
    [undefined, tokens.select({})['ki-skeleton-line-size'], 'stretch'],
    [undefined, tokens.select({})['ki-skeleton-line-size'], 'stretch'],
    ['70%', tokens.select({})['ki-skeleton-line-size'], 'flex-start'],
  ]);
  expect(
    hosts('View').some(
      (node) => styles(node).direction === 'rtl' && node.props.focusable === false,
    ),
  ).toBe(true);
  for (const layer of layers()) expect(isHiddenFromAccessibility(layer)).toBe(true);
});

it('S2 S7 S11 keeps explicit dp, percentage and rem dimensions and follows theme overrides on touch', async () => {
  const view = await renderThemed(
    <KiSkeleton shape="circle" size="40px" animated={false} />,
    options,
  );
  expect(hosts('View').some((node) => styles(node).width === 40)).toBe(true);
  expect(styles(first(layers()))).toMatchObject({ aspectRatio: 1, borderRadius: '50%' });
  await view.rerender(
    themed(<KiSkeleton shape="rect" inlineSize="160px" blockSize="96px" animated={false} />, {
      ...options,
      density: 'touch',
      tokens: { 'ki-skeleton-bg': '#222222', 'ki-skeleton-radius': 9 },
    }),
  );
  expect(hosts('View').some((node) => styles(node).width === 160)).toBe(true);
  expect(styles(first(layers()))).toMatchObject({
    height: 96,
    borderRadius: 9,
    backgroundColor: '#222222',
  });
  await view.rerender(
    themed(<KiSkeleton size="3rem" inlineSize="50%" animated={false} />, options),
  );
  expect(hosts('View').some((node) => styles(node).width === '50%')).toBe(true);
  expect(styles(first(layers())).height).toBe(48);
});

it('S8 S9 stops the shimmer for author choice, reduced motion and increased contrast', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const view = await renderThemed(<KiSkeleton animated={false} />, options);
  expect(timing).not.toHaveBeenCalled();
  await view.rerender(
    themed(<KiSkeleton />, {
      ...options,
      theme: (settings) => selectNativeTheme({ ...settings, reducedMotion: true }),
    }),
  );
  expect(timing).not.toHaveBeenCalled();
  await view.rerender(
    themed(<KiSkeleton />, {
      ...options,
      theme: (settings) => selectNativeTheme({ ...settings, increasedContrast: true }),
    }),
  );
  expect(timing).not.toHaveBeenCalled();
  expect(styles(first(layers())).borderWidth).toBeGreaterThan(0);
});
