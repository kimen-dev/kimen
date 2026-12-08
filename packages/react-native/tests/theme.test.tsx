// @spec:277-react-native-foundation
import { expect, it, jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Dimensions, Platform, Text, useColorScheme } from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/x';
import * as nativeTheme from '@kimen/react-native/theme';
import { KimenThemeProvider, useKimenTheme } from '@kimen/react-native/theme';
import { themed, styles } from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

function Swatch() {
  const view = useKimenTheme();
  return (
    <Text testID="swatch" style={{ color: view.tokens['ki-text-high-em'] }}>
      {[
        view.scheme,
        view.increasedContrast,
        view.reducedTransparency,
        view.reducedMotion,
        view.boldText,
        view.fontScale,
      ].join('/')}
    </Text>
  );
}

it.each(nativeThemeNames)(
  'S3 S4 applies the device appearance and a scheme override without remounting users in %s',
  async (name) => {
    const selectNativeTheme = themeSelector(name);
    jest.mocked(useColorScheme).mockReturnValue('dark');
    const view = await render(
      <KimenThemeProvider theme={selectNativeTheme}>
        <Swatch />
      </KimenThemeProvider>,
    );
    expect(screen.getByTestId('swatch')).toHaveTextContent(/^dark/u);
    const dark = styles(screen.getByTestId('swatch')).color;
    await view.rerender(
      <KimenThemeProvider theme={selectNativeTheme} scheme="light">
        <Swatch />
      </KimenThemeProvider>,
    );
    expect(screen.getByTestId('swatch')).toHaveTextContent(/^light/u);
    expect(styles(screen.getByTestId('swatch')).color).not.toEqual(dark);
    jest.mocked(useColorScheme).mockReturnValue('light');
  },
);

it.each(nativeThemeNames)(
  'S4 a nested scheme and density override recomposes inherited component groups in %s',
  async (name) => {
    const selectNativeTheme = themeSelector(name);
    const label = 'Nested action';
    const inner = (scheme: 'light' | 'dark', density: 'compact' | 'touch') =>
      themed(
        <KimenThemeProvider theme={selectNativeTheme} scheme={scheme} density={density}>
          <KiButton>{label}</KiButton>
        </KimenThemeProvider>,
        { theme: selectNativeTheme, groups: themeGroups(name, 'ki-button', 'ki-spinner') },
      );
    const view = await render(inner('light', 'compact'));
    const painted = () =>
      screen
        .getByRole('button', { name: label })
        .queryAll((node) => typeof styles(node).backgroundColor === 'string')
        .map(styles)
        .find((style) => 'minHeight' in style);
    const light = painted();
    expect(light?.backgroundColor).toEqual(expect.any(String));
    await view.rerender(inner('dark', 'touch'));
    expect(painted()?.backgroundColor).not.toEqual(light?.backgroundColor);
    expect(painted()?.minHeight).toBeGreaterThan(Number(light?.minHeight));
  },
);

it.each(nativeThemeNames)(
  'S5 S6 reads preferences, follows events and removes subscriptions in %s',
  async (name) => {
    const selectNativeTheme = themeSelector(name);
    const handlers = new Map<string, (flag: boolean) => void>();
    const remove = jest.fn();
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((name, handler) => {
      handlers.set(name, (flag) => {
        (handler as (flag: boolean) => void)(flag);
      });
      return { remove };
    });
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'isDarkerSystemColorsEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'isBoldTextEnabled').mockResolvedValue(false);
    const size = Dimensions.get('window');
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...size, fontScale: 2 });
    const result = await render(
      <KimenThemeProvider theme={selectNativeTheme} scheme="light">
        <Swatch />
      </KimenThemeProvider>,
    );
    expect(screen.getByTestId('swatch')).toHaveTextContent('light/false/false/false/false/2');
    await act(() => handlers.get('darkerSystemColorsChanged')?.(true));
    expect(screen.getByTestId('swatch')).toHaveTextContent('light/true/true/false/false/2');
    await act(() => {
      handlers.get('darkerSystemColorsChanged')?.(false);
      handlers.get('reduceTransparencyChanged')?.(true);
      handlers.get('reduceMotionChanged')?.(true);
      handlers.get('boldTextChanged')?.(true);
    });
    expect(screen.getByTestId('swatch')).toHaveTextContent('light/false/true/true/true/2');
    await result.unmount();
    expect(remove).toHaveBeenCalledTimes(4);
  },
);

it.each(nativeThemeNames)(
  'S5 Android follows high contrast and subscribes only to supported preferences in %s',
  async (name) => {
    const selectNativeTheme = themeSelector(name);
    jest.replaceProperty(Platform, 'OS', 'android');
    const handlers = new Map<string, (flag: boolean) => void>();
    const remove = jest.fn();
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((name, handler) => {
      handlers.set(name, (flag) => {
        (handler as (flag: boolean) => void)(flag);
      });
      return { remove };
    });
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const contrast = jest
      .spyOn(AccessibilityInfo, 'isHighTextContrastEnabled')
      .mockResolvedValue(true);
    contrast.mockClear();
    const result = await render(
      themed(<Swatch />, { scheme: 'light', theme: selectNativeTheme, groups: [] }),
    );
    expect(contrast).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('swatch')).toHaveTextContent(/^light\/true\/true\/false\/false\//u);
    expect([...handlers.keys()].sort()).toEqual(['highTextContrastChanged', 'reduceMotionChanged']);
    await act(() => handlers.get('highTextContrastChanged')?.(false));
    expect(screen.getByTestId('swatch')).toHaveTextContent(/^light\/false\/false\//u);
    await result.unmount();
    expect(remove).toHaveBeenCalledTimes(2);
  },
);

it('S8 the public glyph entry registers a named image and preserves unknown-name behavior', async () => {
  await render(
    themed(
      <>
        <KiIcon name="x" label="Close" />
        <KiIcon name="missing-name" label="Missing" />
      </>,
    ),
  );
  expect(screen.getByRole('image', { name: 'Close' })).toBeOnTheScreen();
  expect(screen.queryByRole('image', { name: 'Missing' })).toBeNull();
});

it('S10 a button needs the loading theme only while it loads', async () => {
  const onmars = themeSelector('onmars');
  const groups = themeGroups('onmars', 'ki-button');
  await render(themed(<KiButton>Save</KiButton>, { theme: onmars, groups }));
  expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();

  const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    await expect(
      render(themed(<KiButton loading>Save</KiButton>, { theme: onmars, groups })),
    ).rejects.toThrow('Missing onmars theme tokens for ki-spinner');
  } finally {
    error.mockRestore();
  }
});

it('leaves group navigation to the first component that can move focus', () => {
  expect(nativeTheme).not.toHaveProperty('useKimenDirectionalNavigation');
});

it('S11 sets a testID on the outermost native view of a component', async () => {
  await render(
    themed(
      <>
        <KiButton testID="save">Save</KiButton>
        <KiIcon testID="close-glyph" name="x" label="Close" />
      </>,
    ),
  );
  expect(screen.getByTestId('save')).toBe(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByTestId('close-glyph', { includeHiddenElements: true })).toBeOnTheScreen();
});
