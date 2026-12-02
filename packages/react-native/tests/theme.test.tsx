// @spec:277-react-native-foundation
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import {
  AccessibilityInfo,
  Dimensions,
  I18nManager,
  Platform,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/x';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import {
  KimenThemeProvider,
  useKimenDirectionalNavigation,
  useKimenTheme,
} from '@kimen/react-native/theme';
import { themed, state, styles } from './support.js';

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

it('S3 S4 applies the device appearance and a scheme override without remounting users', async () => {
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
});

it('S4 a nested scheme and density override recomposes inherited component groups', async () => {
  const name = 'Nested action';
  const inner = (scheme: 'light' | 'dark', density: 'compact' | 'touch') =>
    themed(
      <KimenThemeProvider theme={selectNativeTheme} scheme={scheme} density={density}>
        <KiButton>{name}</KiButton>
      </KimenThemeProvider>,
    );
  const view = await render(inner('light', 'compact'));
  const painted = () =>
    screen
      .getByRole('button', { name })
      .queryAll((node) => typeof styles(node).backgroundColor === 'string')
      .map(styles)
      .find((style) => 'minHeight' in style);
  const light = painted();
  expect(light?.backgroundColor).toEqual(expect.any(String));
  await view.rerender(inner('dark', 'touch'));
  expect(painted()?.backgroundColor).not.toEqual(light?.backgroundColor);
  expect(painted()?.minHeight).toBeGreaterThan(Number(light?.minHeight));
});

it('S5 S6 reads preferences, follows events and removes subscriptions', async () => {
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
});

it('S5 Android follows high contrast and subscribes only to supported preferences', async () => {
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
  const result = await render(themed(<Swatch />, { scheme: 'light' }));
  expect(contrast).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('swatch')).toHaveTextContent(/^light\/true\/true\/false\/false\//u);
  expect([...handlers.keys()].sort()).toEqual(['highTextContrastChanged', 'reduceMotionChanged']);
  await act(() => handlers.get('highTextContrastChanged')?.(false));
  expect(screen.getByTestId('swatch')).toHaveTextContent(/^light\/false\/false\//u);
  await result.unmount();
  expect(remove).toHaveBeenCalledTimes(2);
});

function DirectionalGroup() {
  const { direction } = useKimenTheme();
  const [selected, setSelected] = useState(0);
  const items = [{ disabled: false }, { disabled: true }, { disabled: false }];
  const handleKey = useKimenDirectionalNavigation(items, selected, setSelected);
  return (
    <View style={{ direction, flexDirection: 'row' }}>
      <TextInput
        accessibilityLabel="Group key input"
        onKeyPress={({ nativeEvent }) => {
          handleKey(nativeEvent.key);
        }}
      />
      <KiButton toggle selected={selected === 0}>
        Overview
      </KiButton>
      <KiButton toggle disabled>
        Unavailable
      </KiButton>
      <KiButton toggle selected={selected === 2}>
        Details
      </KiButton>
    </View>
  );
}

it('S7 a host Left key requests the next enabled Kimen control in an RTL group', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await render(themed(<DirectionalGroup />));
  const overview = screen.getByRole('togglebutton', { name: 'Overview' });
  const details = screen.getByRole('togglebutton', { name: 'Details' });
  expect(state(overview).checked).toBe(true);
  await fireEvent(screen.getByLabelText('Group key input'), 'keyPress', {
    nativeEvent: { key: 'ArrowLeft' },
  });
  expect(state(details).checked).toBe(true);
  expect(state(overview).checked).toBe(false);
});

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
