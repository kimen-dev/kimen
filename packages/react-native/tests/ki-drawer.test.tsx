// @native:ki-drawer
// @spec:103-ki-drawer
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager, Platform, Pressable, Text, View } from 'react-native';

import { KiDrawer } from '@kimen/react-native/ki-drawer';
import type { KiDrawerProps } from '@kimen/react-native/ki-drawer';
import {
  action,
  first,
  hosts,
  measurePanel,
  modal,
  modalContainer,
  overlayTests,
  scrim,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = overlayTests('ki-drawer');

const heading = 'Edit incident';
const drawer = (props: Omit<KiDrawerProps, 'heading'> = {}) => (
  <KiDrawer heading={heading} open {...props}>
    Incident notes
  </KiDrawer>
);

async function swipe(x: number, y: number) {
  const handle = screen.getByTestId('kimen-drawer-handle');
  await fireEvent(handle, 'touchStart', { nativeEvent: { pageX: 0, pageY: 0, identifier: 0 } });
  await fireEvent(handle, 'touchEnd', { nativeEvent: { pageX: x, pageY: y, identifier: 0 } });
}

it('S1 S4 S8 S14 S15 synchronously guards the button, scrim and programmatic close', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>().mockReturnValue(false);
  const view = await renderOverlay(drawer({ onKiClose: close, closeLabel: 'Dismiss sheet' }));
  measurePanel(50, 50, 200, 300);
  await fireEvent.press(action('Dismiss sheet'));
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  await view.rerender(overlayTheme(drawer({ open: false, onKiClose: close })));
  expect(close.mock.calls.map(([detail]) => detail.reason)).toEqual([
    'button',
    'backdrop',
    'method',
  ]);
  expect(screen.getByText(heading)).toBeOnTheScreen();
  close.mockReturnValue(undefined);
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  expect(close).toHaveBeenCalledTimes(4);
  expect(close).toHaveBeenLastCalledWith({ reason: 'backdrop' });
  expect(screen.queryByText(heading)).toBeNull();
});

it('S4 S7 requests dismissal through the same gate for Android back and iOS accessibility escape', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>().mockReturnValue(false);
  const restore = jest.fn();
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderOverlay(drawer({ onKiClose: close, restoreFocus: restore }));
  await fireEvent(modal(), 'requestClose');
  expect(close).toHaveBeenNthCalledWith(1, { reason: 'escape' });
  expect(restore).not.toHaveBeenCalled();
  jest.replaceProperty(Platform, 'OS', 'ios');
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(close).toHaveBeenNthCalledWith(2, { reason: 'escape' });
  expect(screen.getByText(heading)).toBeOnTheScreen();
  jest.replaceProperty(Platform, 'OS', 'android');
  close.mockReturnValue(undefined);
  await fireEvent(modal(), 'requestClose');
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(close).toHaveBeenCalledTimes(3);
  expect(restore).toHaveBeenCalledTimes(1);
});

it('S4 S5 S6 S16 S17 distinguishes swipe, aborted gesture and disabled scrim', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>().mockReturnValue(false);
  const view = await renderOverlay(
    drawer({ placement: 'bottom', closeOnBackdrop: false, onKiClose: close }),
  );
  expect(screen.queryByTestId('kimen-overlay-scrim', { includeHiddenElements: true })).toBeNull();
  expect(modal().props.allowSwipeDismissal).toBe(false);
  await swipe(60, 50);
  await swipe(1, 25);
  const handle = screen.getByTestId('kimen-drawer-handle');
  await fireEvent(handle, 'touchStart', { nativeEvent: { pageX: 0, pageY: 0, identifier: 0 } });
  await fireEvent(handle, 'touchCancel');
  await fireEvent(handle, 'touchEnd', { nativeEvent: { pageX: 0, pageY: 80, identifier: 0 } });
  expect(close).not.toHaveBeenCalled();
  await swipe(2, 60);
  expect(close).toHaveBeenCalledWith({ reason: 'swipe' });
  expect(screen.getByText(heading)).toBeOnTheScreen();
  close.mockReturnValue(undefined);
  await view.rerender(overlayTheme(drawer({ placement: 'bottom', onKiClose: close })));
  await swipe(5, 65);
  expect(close).toHaveBeenCalledTimes(2);
  expect(screen.queryByText(heading)).toBeNull();
});

it('S2 S3 S9 S10 S11 S13 S18 lays out a logical inline panel and keeps its sibling action available', async () => {
  const outside = jest.fn();
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderOverlay(
    <View>
      <Pressable onPress={outside} accessibilityRole="button" accessibilityLabel="Save" />
      {drawer({
        modal: false,
        placement: 'start',
        size: '144px',
        footer: <Text>Footer action</Text>,
        headerActions: <Text>Header action</Text>,
      })}
    </View>,
    { tokens: { 'ki-drawer-bg': '#112233' }, density: 'touch' },
  );
  expect(hosts('Modal')).toHaveLength(0);
  await fireEvent.press(action('Save'));
  expect(outside).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Footer action')).toBeOnTheScreen();
  expect(screen.getByText('Header action')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: heading }).props.focusable).toBe(false);
  expect(styles(action('Close')).minHeight).toBeGreaterThanOrEqual(44);
  const surface = first(hosts('View').filter((node) => node.props.role === 'dialog'));
  expect(styles(surface)).toMatchObject({ opacity: 1, width: 144, backgroundColor: '#112233' });
  expect(
    hosts('View').some(
      (node) => styles(node).direction === 'rtl' && styles(node).alignItems === 'flex-start',
    ),
  ).toBe(true);
});

it('S19 an initially open non-modal drawer leaves screen-reader and hardware focus on the page', async () => {
  jest.useFakeTimers();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const imperative = jest
    .spyOn((View as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  try {
    await renderOverlay(
      <View>
        <Pressable accessibilityRole="button" accessibilityLabel="Save" />
        {drawer({ modal: false })}
      </View>,
    );
    await act(async () => {
      await jest.runAllTimersAsync();
    });
    expect(hosts('Modal')).toHaveLength(0);
    expect(screen.getByText(heading)).toBeOnTheScreen();
    expect(focus).not.toHaveBeenCalled();
    expect(imperative).not.toHaveBeenCalled();
  } finally {
    imperative.mockRestore();
    focus.mockRestore();
    jest.useRealTimers();
  }
});

it('S16 a scrim touch that ends inside the measured drawer never reaches the close guard', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>();
  measurePanel(50, 50, 200, 300);
  await renderOverlay(drawer({ onKiClose: close }));
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 51, locationY: 110 } });
  expect(close).not.toHaveBeenCalled();
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  expect(close).toHaveBeenCalledWith({ reason: 'backdrop' });
});

it('S12 keeps the sheet boundary and Close label visible in increased contrast', async () => {
  await renderOverlay(drawer(), { theme: increasedTheme });
  const dialog = styles(
    first(
      hosts('View').filter(
        ({ props }) =>
          props.role === 'dialog' && props.accessibilityLabel === heading && props.style,
      ),
    ),
  );
  const page = increasedTheme().tokens['ki-surface-base'];
  expect(Number(dialog.borderWidth)).toBeGreaterThan(0);
  expect(
    formContrast(String(dialog.borderColor), String(dialog.backgroundColor), page),
  ).toBeGreaterThanOrEqual(3);
  expect(
    formContrast(
      String(styles(screen.getByText('Close')).color),
      String(dialog.backgroundColor),
      page,
    ),
  ).toBeGreaterThanOrEqual(3);
});
