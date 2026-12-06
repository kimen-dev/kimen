// @native:ki-indicator
// @spec:024-ki-indicator
import { expect, it, jest } from '@jest/globals';
import { isHiddenFromAccessibility, screen } from '@testing-library/react-native';
import { Animated, I18nManager } from 'react-native';
import { KiIndicator } from '@kimen/react-native/ki-indicator';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens } from '@kimen/react-native/theme/onmars/ki-indicator';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialIndicator } from '@kimen/react-native/theme/material3/ki-indicator';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const theme: typeof selectNativeTheme = (settings) =>
  selectNativeTheme({ ...settings, reducedMotion: true });
const options = { theme, groups: [tokens], scheme: 'light' as const };
const label = 'Slide position';
const dots = () => hosts('View').filter((node) => styles(node).borderWidth !== undefined);
const current = () => dots().findIndex((node) => Number(styles(node).borderWidth) > 0) + 1;

it('S1 S2 S3 S4 S6 S7 S8 S11 marks only the bounded, one-based current position and exposes one RTL graphic', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const timing = jest.spyOn(Animated, 'timing');
  const view = await renderThemed(<KiIndicator label={label} count={5} current={2} />, options);
  expect(dots()).toHaveLength(5);
  expect(current()).toBe(2);
  const graphic = screen.getByRole('image', { name: 'Slide position, 2 / 5' });
  expect(graphic.props.focusable).toBe(false);
  expect(styles(graphic)).toMatchObject({ direction: 'rtl', flexDirection: 'row' });
  for (const dot of dots()) expect(isHiddenFromAccessibility(dot)).toBe(true);
  for (const [input, position] of [
    [3, 3],
    [9, 5],
    [Number.NaN, 1],
  ]) {
    await view.rerender(themed(<KiIndicator label={label} count={5} current={input} />, options));
    expect(current()).toBe(position);
    expect(
      screen.getByRole('image', { name: `${label}, ${String(position)} / 5` }),
    ).toBeOnTheScreen();
  }
  expect(timing).not.toHaveBeenCalled();
  await view.rerender(themed(<KiIndicator label={label} count={100} current={30} />, options));
  expect(dots()).toHaveLength(20);
  expect(current()).toBe(20);
});

it('S9 S10 projects Material 3 geometry and dark Onmars ink', async () => {
  const view = await renderThemed(<KiIndicator label={label} count={2} />, {
    theme: (settings) => material({ ...settings, reducedMotion: true }),
    groups: [materialIndicator],
  });
  expect(styles(first(dots())).width).toBe(
    materialIndicator.select({})['ki-indicator-dot-current-inline-size'],
  );
  await view.rerender(
    themed(<KiIndicator label={label} count={1} />, { ...options, scheme: 'dark' }),
  );
  expect(styles(first(dots())).borderColor).toBe(
    tokens.select({ scheme: 'dark' })['ki-indicator-dot-current-color'],
  );
});

it('S5 ignores an unsupported appearance prop and keeps the default dots', async () => {
  const options = {
    groups: [tokens],
    theme: (input?: Parameters<typeof selectNativeTheme>[0]) =>
      selectNativeTheme({ ...input, reducedMotion: true }),
  };
  const indicator = () => screen.getByRole('image', { name: 'Slides, 2 / 3' });
  const appearance = () =>
    indicator()
      .children.filter((child) => typeof child !== 'string')
      .map(styles);
  const view = await renderThemed(<KiIndicator count={3} current={2} label="Slides" />, options);
  const defaultDots = appearance();
  expect(defaultDots).toHaveLength(3);
  const unsupportedAppearance = { variant: 'numbered' };
  await view.rerender(
    themed(
      <KiIndicator count={3} current={2} label="Slides" {...unsupportedAppearance} />,
      options,
    ),
  );
  expect(appearance()).toEqual(defaultDots);
});
