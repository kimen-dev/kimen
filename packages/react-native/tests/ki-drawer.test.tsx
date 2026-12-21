// @native:ki-drawer
// @spec:103-ki-drawer
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  I18nManager,
  Platform,
  Pressable,
  TextInput,
  Text,
  View,
} from 'react-native';

import { KiDrawer } from '@kimen/react-native/ki-drawer';
import type { KiDrawerProps } from '@kimen/react-native/ki-drawer';
import {
  action,
  first,
  hosts,
  material,
  measurePanel,
  mockJavaScriptAnimations,
  modal,
  modalContainer,
  overlayTests,
  scrim,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = overlayTests('ki-drawer');

const heading = 'Edit incident';
const drawer = (props: Partial<KiDrawerProps> = {}) => (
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
  jest.useFakeTimers();
  // Drive the values bound to the rendered panel without a native frame clock.
  jest.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(1);
  const timing = jest.spyOn(Animated, 'timing').mockImplementation((value, options) => {
    const { toValue, duration = 0 } = options;
    if (!(value instanceof Animated.Value) || typeof toValue !== 'number') {
      throw new Error('Expected a scalar drawer animation');
    }

    let midpoint: ReturnType<typeof setTimeout> | undefined;
    let end: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      clearTimeout(midpoint);
      clearTimeout(end);
    };
    return {
      start(complete) {
        midpoint = setTimeout(
          () => {
            value.setValue(0.5);
          },
          Math.floor(duration / 2),
        );
        end = setTimeout(() => {
          value.setValue(toValue);
          complete?.({ finished: true });
        }, duration);
      },
      stop,
      reset: stop,
    };
  });

  const panel = () => first(hosts('View').filter((node) => node.props.role === 'dialog'));
  await renderOverlay(drawer(), { motion: true });
  const [, entrance] = first(timing.mock.calls);
  const entranceDuration = entrance.duration;
  if (!entranceDuration) throw new Error('Missing drawer entrance duration');
  await act(() => jest.advanceTimersByTimeAsync(Math.floor(entranceDuration / 2)));
  expect(styles(panel()).opacity ?? 1).toBe(1);

  await fireEvent(modal(), 'show');
  const beforeClose = timing.mock.calls.length;
  await fireEvent.press(action('Close'));
  const [fade, travel] = timing.mock.calls.slice(beforeClose);
  if (!fade?.[1].duration || !travel?.[1].duration) throw new Error('Missing drawer exit');
  expect(fade[0]).not.toBe(travel[0]);
  expect(modal().props.visible).toBe(true);
  expect(styles(panel()).opacity).toBe(1);

  const duration = Math.max(fade[1].duration, travel[1].duration);
  const halfway = Math.floor(fade[1].duration / 2);
  await act(() => jest.advanceTimersByTimeAsync(halfway));
  expect(modal().props.visible).toBe(true);
  expect(styles(panel()).opacity).toBe(0.5);

  await act(() => jest.advanceTimersByTimeAsync(duration - halfway));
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

it.each([
  [false, false],
  [false, true],
  [true, false],
  [true, true],
])(
  'S4 guards an open=false edge when modal starts %s and the guard vetoes: %s',
  async (modalBefore, veto) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const onKiClose = jest
      .fn<NonNullable<KiDrawerProps['onKiClose']>>()
      .mockReturnValue(veto ? false : undefined);
    const view = await renderOverlay(drawer({ modal: modalBefore, onKiClose }));
    let dismiss: (() => void) | undefined;
    if (modalBefore) {
      await fireEvent(modal(), 'show');
      dismiss = modal().props.onDismiss as () => void;
    }

    await view.rerender(overlayTheme(drawer({ modal: !modalBefore, open: false, onKiClose })));
    expect(onKiClose.mock.calls).toEqual([[{ reason: 'method' }]]);
    if (!veto && dismiss) await act(dismiss);
    if (veto) {
      expect(screen.getByText(heading)).toBeOnTheScreen();
      if (!modalBefore) expect(modal().props.visible).toBe(true);
      else expect(hosts('Modal')).toHaveLength(0);
    } else {
      expect(screen.queryByText(heading)).toBeNull();
    }
    expect(onKiClose).toHaveBeenCalledTimes(1);
  },
);

it('S4 keeps the visible drawer and close guard current after a host close is vetoed', async () => {
  const veto = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>().mockReturnValue(false);
  const accept = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>();
  const view = await renderOverlay(drawer({ modal: false, onKiClose: veto }));
  await view.rerender(overlayTheme(drawer({ modal: false, open: false, onKiClose: veto })));
  expect(veto.mock.calls).toEqual([[{ reason: 'method' }]]);

  await view.rerender(
    overlayTheme(
      drawer({ modal: false, open: false, heading: 'Updated drawer', onKiClose: accept }),
    ),
  );
  expect(screen.getByText('Updated drawer')).toBeOnTheScreen();
  await fireEvent.press(action('Close'));
  expect(accept.mock.calls).toEqual([[{ reason: 'button' }]]);
  expect(veto).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Updated drawer')).toBeNull();
});

it('S3 S19 invalidates retained surface callbacks when switching drawer modes', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>();
  const view = await renderOverlay(drawer({ onKiClose: close }));
  await fireEvent(modal(), 'show');
  const back = modal().props.onRequestClose as () => void;

  await view.rerender(overlayTheme(drawer({ modal: false, onKiClose: close })));
  await act(back);
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByText(heading)).toBeOnTheScreen();

  const inlineClose = action('Close').props.onAccessibilityTap as () => void;
  await view.rerender(overlayTheme(drawer({ onKiClose: close })));
  await fireEvent(modal(), 'show');
  await act(inlineClose);
  expect(close).not.toHaveBeenCalled();
  expect(screen.getByText(heading)).toBeOnTheScreen();
});

it('S2 S3 S9 retains focus on the same drawer surface across sizing and placement', async () => {
  const window = Dimensions.get('window');
  const screenSize = Dimensions.get('screen');
  try {
    const view = await renderOverlay(drawer({ placement: 'start' }));
    await fireEvent(modal(), 'show');
    const close = action('Close');
    const parent = close.parent;
    await fireEvent(close, 'focus');
    const ring = styles(close).outlineWidth;
    expect(ring).toBeGreaterThan(0);
    for (const [width, placement] of [
      [599, 'start'],
      [600, 'bottom'],
      [599, 'start'],
    ] as const) {
      await act(() => {
        Dimensions.set({
          window: { ...window, width, fontScale: 2 },
          screen: { ...screenSize, width, fontScale: 2 },
        });
      });
      await view.rerender(overlayTheme(drawer({ placement })));
      expect(action('Close')).toBe(close);
      expect(close.parent).toBe(parent);
      expect(styles(close).outlineWidth).toBe(ring);
    }
  } finally {
    await act(() => {
      Dimensions.set({ window, screen: screenSize });
    });
  }
});

it('S7 gives the first enabled field input focus when the modal drawer is shown', async () => {
  const focus = jest.spyOn(
    (TextInput as unknown as { prototype: { focus: () => void } }).prototype,
    'focus',
  );
  await renderOverlay(
    <KiDrawer open heading="Review">
      <TextInput accessibilityLabel="Unavailable" editable={false} />
      <TextInput accessibilityLabel="Notes" />
    </KiDrawer>,
  );
  await fireEvent(modal(), 'show');
  expect(focus).toHaveBeenCalledTimes(1);
  expect(focus.mock.instances[0]).toMatchObject({ props: { accessibilityLabel: 'Notes' } });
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

it('S10 paints the drawer heading and footer divider with the theme typography and hairline', async () => {
  const content = drawer({ modal: false, footer: <Text>Save changes</Text> });
  const view = await renderOverlay(content);
  expect(styles(screen.getByText(heading))).toMatchObject({ fontWeight: 700, lineHeight: 24 });
  const footer = screen.getByText('Save changes').parent;
  if (!footer) throw new Error('Expected drawer footer');
  expect(styles(footer).borderTopWidth).toBe(1);
  await view.rerender(overlayTheme(content, { theme: material }));
  expect(styles(screen.getByText(heading))).toMatchObject({ fontWeight: 500, lineHeight: 28 });
  expect(styles(footer).borderTopWidth).toBe(0);
});
