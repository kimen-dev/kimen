// @native:ki-drawer
// @spec:103-ki-drawer
import { tokens as baseDrawer } from '@kimen/react-native/theme/onmars/ki-drawer';
import { tokens as drawerMaterial } from '@kimen/react-native/theme/material3/ki-drawer';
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
  mockJavaScriptAnimations,
  modal,
  modalContainer,
  overlayTests,
  scrim,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = overlayTests([baseDrawer, drawerMaterial]);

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
  await fireEvent(modal(), 'show');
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
  await fireEvent(modal(), 'show');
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

it('S7 keeps a canceled drawer presentation from consuming the next iOS dismissal', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'ios');
  const initialFocus = jest.fn();
  const restoreFocus = jest.fn();
  const sample = (open: boolean) => drawer({ open, initialFocus, restoreFocus });
  const view = await renderOverlay(sample(true));
  const dismissA = modal().props.onDismiss as () => void;
  await view.rerender(overlayTheme(sample(false)));
  await view.rerender(overlayTheme(sample(true)));
  await act(modal().props.onShow as () => void);
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(initialFocus).toHaveBeenCalledTimes(1);
  const dismissB = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await act(dismissA);
  expect(restoreFocus).not.toHaveBeenCalled();
  await act(dismissB);
  expect(restoreFocus).toHaveBeenCalledTimes(1);
});

it('S4 S7 ignores an earlier drawer opening’s queued Escape and Close', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>();
  const view = await renderOverlay(drawer());
  await fireEvent(modal(), 'show');
  const dismissA = modal().props.onDismiss as () => void;
  const escapeA = modal().props.onRequestClose as () => void;
  const closeA = action('Close').props.onAccessibilityTap as () => void;
  await view.rerender(overlayTheme(drawer({ open: false })));
  await view.rerender(overlayTheme(drawer({ onKiClose: close })));
  await act(dismissA);
  await fireEvent(modal(), 'show');

  await act(escapeA);
  await act(closeA);
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByText(heading)).toBeOnTheScreen();
  await fireEvent(modal(), 'requestClose');
  expect(close.mock.calls).toEqual([[{ reason: 'escape' }]]);
});

it('S4 S5 S6 S16 S17 distinguishes swipe, aborted gesture and disabled scrim', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>().mockReturnValue(false);
  const view = await renderOverlay(
    drawer({ placement: 'bottom', closeOnBackdrop: false, onKiClose: close }),
  );
  expect(screen.queryByTestId('kimen-overlay-scrim', { includeHiddenElements: true })).toBeNull();
  expect(modal().props.allowSwipeDismissal).toBe(false);
  await fireEvent(modal(), 'show');
  await swipe(60, 50);
  await swipe(1, 25);
  const handle = screen.getByTestId('kimen-drawer-handle');
  await fireEvent(handle, 'touchStart', { nativeEvent: { pageX: 0, pageY: 0, identifier: 0 } });
  await fireEvent(handle, 'touchCancel', { nativeEvent: { identifier: 0 } });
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

it('S5 S6 S16 discards touch events across an animated inline Drawer reopen', async () => {
  const timing = mockJavaScriptAnimations();
  const closeB = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>();
  const motion = { motion: true };
  const sample = (open: boolean, onKiClose?: KiDrawerProps['onKiClose']) =>
    drawer({ open, modal: false, placement: 'bottom', ...(onKiClose && { onKiClose }) });
  const view = await renderOverlay(sample(true), motion);
  const handle = () => screen.getByTestId('kimen-drawer-handle');
  const start = { nativeEvent: { identifier: 0, pageX: 0, pageY: 0 } };
  const end = { nativeEvent: { identifier: 0, pageX: 0, pageY: 80 } };

  await fireEvent(handle(), 'touchStart', start);
  const cancelA = handle().props.onTouchCancel as (event: typeof start) => void;
  await view.rerender(overlayTheme(sample(false), motion));
  const exitDuration = timing.mock.lastCall?.[1].duration ?? 0;
  await view.rerender(overlayTheme(sample(true, closeB), motion));
  await act(() => jest.advanceTimersByTimeAsync(exitDuration + 17));
  await fireEvent(handle(), 'touchEnd', end);
  expect(closeB).not.toHaveBeenCalled();

  await fireEvent(handle(), 'touchStart', start);
  await act(() => {
    cancelA(start);
  });
  await fireEvent(handle(), 'touchEnd', end);
  expect(closeB.mock.calls).toEqual([[{ reason: 'swipe' }]]);
});

it('S9 S11 keeps the drawer panel opaque during its entrance slide', async () => {
  const timing = mockJavaScriptAnimations();
  await renderOverlay(<KiDrawer heading="Edit incident" open />, { motion: true });
  const duration = timing.mock.lastCall?.[1].duration;
  if (!duration) throw new Error('Missing drawer entrance duration');
  const panel = () => first(hosts('View').filter((node) => node.props.role === 'dialog'));
  expect(styles(panel()).opacity ?? 1).toBe(1);
  expect(styles(panel()).transform).toBeDefined();
  await act(() => jest.advanceTimersByTimeAsync(Math.floor(duration / 2)));
  expect(styles(panel()).opacity ?? 1).toBe(1);
});

it('S11 fades from full opacity when a close interrupts drawer entry', async () => {
  const timing = mockJavaScriptAnimations();
  const panel = () => first(hosts('View').filter((node) => node.props.role === 'dialog'));
  await renderOverlay(drawer(), { motion: true });
  const duration = timing.mock.lastCall?.[1].duration;
  if (!duration) throw new Error('Missing drawer entrance duration');
  await act(() => jest.advanceTimersByTimeAsync(Math.floor(duration / 2)));
  expect(styles(panel()).opacity ?? 1).toBe(1);

  await fireEvent(modal(), 'show');
  await fireEvent.press(action('Close'));
  expect(modal().props.visible).toBe(true);
  expect(styles(panel()).opacity).toBe(1);

  await act(() => jest.advanceTimersByTimeAsync(Math.floor(duration / 2)));
  expect(modal().props.visible).toBe(true);
  expect(styles(panel()).opacity).toBeGreaterThan(0);
  expect(styles(panel()).opacity).toBeLessThan(1);

  await act(() => jest.advanceTimersByTimeAsync(duration));
  expect(screen.queryByText(heading, { includeHiddenElements: true })).toBeNull();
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
  expect(styles(surface)).toMatchObject({ width: 144, backgroundColor: '#112233' });
  expect(styles(surface).opacity ?? 1).toBe(1);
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
  await fireEvent(modal(), 'show');
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 51, locationY: 110 } });
  expect(close).not.toHaveBeenCalled();
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  expect(close).toHaveBeenCalledWith({ reason: 'backdrop' });
});
