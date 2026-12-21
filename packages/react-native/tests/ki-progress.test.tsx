// @native:ki-progress
// @spec:015-ki-progress
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Animated, I18nManager, Platform } from 'react-native';

import { formContrast } from '../src/form-contrast.js';
import { KiProgress } from '@kimen/react-native/ki-progress';
import { hosts, overlayTests, styles } from './overlay-support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

const { expectProfilePaint, overlayTheme, renderOverlay } = overlayTests('ki-progress');

const label = 'Uploading report.pdf';
const progress = () => screen.getByRole('progressbar', { name: label });
const fill = () =>
  styles(screen.getByTestId('kimen-progress-fill', { includeHiddenElements: true }));

it('S1 S7 S8 S13 renders and updates the completed fraction without hardware focus', async () => {
  const view = await renderOverlay(<KiProgress label={label} value={40} />);
  expect(fill().width).toBe('40%');
  expect(progress().props.accessibilityValue).toEqual({ min: 0, max: 100, now: 40 });
  expect(progress().props.focusable).toBe(false);
  await view.rerender(overlayTheme(<KiProgress label={label} value={80} />));
  expect(fill().width).toBe('80%');
  expect(progress().props.accessibilityValue).toMatchObject({ now: 80 });
});

it('S2 uses the same fraction in the SVG ring', async () => {
  await renderOverlay(<KiProgress label={label} shape="circular" value={40} />);
  const circles = hosts('RNSVGCircle');
  const dash = circles[1]?.props.strokeDasharray as readonly [string, string];
  expect(circles).toHaveLength(2);
  expect(Number(dash[0]) / Number(dash[1])).toBeCloseTo(0.4);
  expect(circles[1]?.props.strokeLinecap).toBe(1);
});

it('S4 S5 S14 clamps numbers and falls back to the linear shape', async () => {
  const view = await renderOverlay(
    <KiProgress label={label} shape={'unknown' as 'linear'} value={250} />,
  );
  expect(fill().width).toBe('100%');
  for (const [value, max, expected] of [
    [-10, 100, 0],
    [NaN, 100, 0],
    [40, 0, 40],
    [40, -5, 40],
    [40, NaN, 40],
  ] as const) {
    await view.rerender(overlayTheme(<KiProgress label={label} value={value} max={max} />));
    expect(fill().width).toBe(`${String(expected)}%`);
    expect(progress().props.accessibilityValue).toEqual({ min: 0, max: 100, now: expected });
  }
});

it('S3 S6 S9 S15 exposes indeterminate activity without a value and respects reduced motion', async () => {
  const animation = jest.spyOn(Animated, 'loop');
  const view = await renderOverlay(<KiProgress label={label} indeterminate value={40} />, {
    motion: true,
  });
  expect(progress().props.accessibilityValue).toBeUndefined();
  expect(animation).toHaveBeenCalledTimes(1);
  animation.mockClear();
  await view.rerender(overlayTheme(<KiProgress label={label} indeterminate value={40} />));
  expect(animation).not.toHaveBeenCalled();
  expect(fill().transform).toBeUndefined();
  expect(fill().width).toBe('40%');
});

it('S10 S11 S12 follows the changed scheme, theme and logical direction', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const bar = <KiProgress label={label} value={40} />;
  const view = await renderOverlay(bar, { scheme: 'light' });
  expect(styles(progress()).direction).toBe('rtl');
  await expectProfilePaint(view, bar, 'ki-progress-indicator-color', () => fill().backgroundColor);
  expect(fill().width).toBe('40%');
});

it('S7 S8 exposes the Android progress reading without opting into hardware focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderOverlay(<KiProgress label={label} value={40} />);
  const host = screen.getByLabelText(label);
  expect(host.props).toMatchObject({
    accessibilityRole: 'progressbar',
    accessibilityValue: { min: 0, max: 100, now: 40 },
    focusable: false,
    screenReaderFocusable: true,
    importantForAccessibility: 'yes',
  });
  expect(host.props.accessible).not.toBe(true);
});

it.each(nativeThemeNames)(
  'S11 selects overlay component groups for %s through a wrapped selector',
  async (name) => {
    const select = themeSelector(name);
    const [tokens] = themeGroups(name, 'ki-progress');
    await renderOverlay(<KiProgress label={label} value={40} />, {
      scheme: 'light',
      theme: (options) => select(options),
    });
    expect(fill().backgroundColor).toBe(
      tokens?.select({ scheme: 'light' })['ki-progress-indicator-color'],
    );
  },
);

it('S2 S6 paints round indeterminate arc caps and no indicator dot at zero', async () => {
  const view = await renderOverlay(<KiProgress label={label} shape="circular" indeterminate />);
  expect(hosts('RNSVGCircle')[1]?.props.strokeLinecap).toBe(1);
  await view.rerender(overlayTheme(<KiProgress label={label} shape="circular" value={0} />));
  expect(hosts('RNSVGCircle')).toHaveLength(1);
});

it.each(
  nativeThemeNames.flatMap((name) =>
    (['light', 'dark'] as const).flatMap((scheme) =>
      [false, true].map((increasedContrast) => ({ name, scheme, increasedContrast })),
    ),
  ),
)(
  'S10 S11 has a 3:1 fill/track boundary in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const selector = themeSelector(name);
    await renderOverlay(<KiProgress label={label} value={40} />, {
      theme: (settings) => selector({ ...settings, increasedContrast }),
      scheme,
    });
    const indicator = screen.getByTestId('kimen-progress-fill', { includeHiddenElements: true });
    const track = indicator.parent ?? indicator;
    const background = String(styles(track).backgroundColor);
    expect(
      formContrast(String(fill().backgroundColor), background, background),
    ).toBeGreaterThanOrEqual(3);
    expect(progress().props.accessibilityValue).toMatchObject({ now: 40, max: 100 });
  },
);
