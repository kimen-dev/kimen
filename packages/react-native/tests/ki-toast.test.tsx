// @native:ki-toast
// @spec:049-ki-toast
import { brushColor, increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Animated, AppState, Platform, Pressable } from 'react-native';

import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { KiToast } from '@kimen/react-native/ki-toast';
import type { KiToastProps } from '@kimen/react-native/ki-toast';
import {
  action,
  first,
  hosts,
  paint,
  queuedSpeech,
  overlayTests,
  spoken,
  styles,
} from './overlay-support.js';
import { backgroundImage, gradient } from './surface-gradient.fixture.js';

const { expectProfilePaint, overlayTheme, renderOverlay } = overlayTests('ki-toast', 'ki-alert');

const title = 'Draft saved';
const content = 'Your work is ready.';
const toast = (props: KiToastProps = {}) => (
  <KiToast heading={title} {...props}>
    {content}
  </KiToast>
);
const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const surface = () =>
  first(
    hosts('View').filter(
      (node) => styles(node).maxWidth !== undefined && styles(node).boxShadow !== undefined,
    ),
  );
const status = () => screen.getByRole('status', { name: `${title} ${content}` });

it('S3 S4 expires once with the supplied or default duration', async () => {
  jest.useFakeTimers();
  const close = jest.fn();
  const view = await renderOverlay(toast({ duration: 4000, onKiDismiss: close }));
  await advance(3999);
  expect(status()).toBeOnTheScreen();
  await advance(1);
  expect(screen.queryByText(title)).toBeNull();
  expect(close).toHaveBeenNthCalledWith(1, { reason: 'timeout' });
  await view.rerender(
    overlayTheme(
      <KiToast key="next" heading={title} onKiDismiss={close}>
        {content}
      </KiToast>,
    ),
  );
  await advance(4999);
  expect(status()).toBeOnTheScreen();
  await advance(1);
  expect(close).toHaveBeenCalledTimes(2);
});

it('S5 S9 S10 S11 S12 S46 holds persistent reasons and dismisses once after the authored action', async () => {
  jest.useFakeTimers();
  const close = jest.fn();
  const undo = jest.fn();
  const actionSlot = (
    <Pressable accessibilityRole="button" accessibilityLabel="Undo" onPress={undo} />
  );
  const view = await renderOverlay(toast({ action: actionSlot, duration: 1, onKiDismiss: close }));
  await advance(1000);
  expect(close).not.toHaveBeenCalled();
  await fireEvent.press(action('Undo'));
  expect(undo).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenNthCalledWith(1, { reason: 'action' });
  expect(undo.mock.invocationCallOrder[0]).toBeLessThan(close.mock.invocationCallOrder[0] ?? 0);
  await view.rerender(overlayTheme(toast({ dismissed: true, onKiDismiss: close })));
  await view.rerender(
    overlayTheme(toast({ dismissed: false, dismissible: false, duration: 0, onKiDismiss: close })),
  );
  expect(screen.queryByRole('button')).toBeNull();
  await advance(6000);
  expect(status()).toBeOnTheScreen();
  await view.rerender(overlayTheme(toast({ tone: 'danger', duration: 1, onKiDismiss: close })));
  await advance(1000);
  expect(action('Dismiss')).toBeEnabled();
  await fireEvent.press(action('Dismiss'));
  expect(close).toHaveBeenNthCalledWith(2, { reason: 'button' });
});

it('S6 S7 S8 S23 preserves the remaining time under focus, pointing and backgrounding', async () => {
  jest.useFakeTimers();
  const app = jest.spyOn(AppState, 'addEventListener').mockClear();
  const close = jest.fn();
  await renderOverlay(toast({ duration: 4000, onKiDismiss: close }));
  await advance(1000);
  await fireEvent(surface(), 'focusCapture');
  await advance(6000);
  expect(status()).toBeOnTheScreen();
  await fireEvent(surface(), 'blurCapture');
  await fireEvent(surface(), 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
  await advance(6000);
  expect(status()).toBeOnTheScreen();
  const listener = app.mock.calls.find(([key]) => key === 'change')?.[1];
  expect(listener).toBeDefined();
  await act(() => {
    listener?.('background');
  });
  await fireEvent(surface(), 'pointerLeave');
  await advance(6000);
  expect(close).not.toHaveBeenCalled();
  await act(() => {
    listener?.('active');
  });
  await advance(2999);
  expect(close).not.toHaveBeenCalled();
  await advance(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it('S22 S25 S30 S43 exposes the two actions in order with native touch targets and handles accessibility escape', async () => {
  const close = jest.fn();
  await renderOverlay(
    toast({
      action: (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo"
          style={{ minWidth: 44, minHeight: 44 }}
        />
      ),
      onKiDismiss: close,
    }),
    { density: 'touch' },
  );
  expect(screen.getAllByRole('button').map((button) => button.props.accessibilityLabel)).toEqual([
    'Undo',
    'Dismiss',
  ]);
  expect(styles(action('Dismiss'))).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(surface(), 'accessibilityEscape');
  expect(close).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledWith({ reason: 'escape' });
});

it.each(['action', 'button'] as const)(
  'S26 hands off after the iOS %s dismissal without a focus event',
  async (reason) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const onKiDismiss = jest.fn();
    const onDismissFocus = jest.fn(() => {
      expect(screen.queryByText(title)).toBeNull();
    });
    await renderOverlay(
      toast({
        action: <Pressable accessibilityRole="button" accessibilityLabel="Undo" />,
        onDismissFocus,
        onKiDismiss,
      }),
    );
    await fireEvent.press(action(reason === 'action' ? 'Undo' : 'Dismiss'));
    expect(onDismissFocus).toHaveBeenCalledTimes(1);
    expect(onKiDismiss.mock.calls).toEqual([[{ reason }]]);
  },
);

it('S27 S28 S29 queues only polite text and announces danger immediately', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const queue = queuedSpeech();
  const announce = spoken();
  const view = await renderOverlay(
    toast({
      tone: 'warning',
      action: <Pressable accessibilityRole="button" accessibilityLabel="Upgrade" />,
    }),
  );
  expect(status()).toBeOnTheScreen();
  expect(screen.queryByRole('image')).toBeNull();
  expect(queue).toHaveBeenCalledWith(`${title} ${content}`, { queue: true });
  expect(announce).not.toHaveBeenCalled();
  await view.rerender(overlayTheme(toast({ tone: 'danger' })));
  expect(screen.getByRole('alert', { name: `${title} ${content}` })).toBeOnTheScreen();
  expect(announce).toHaveBeenCalledWith(`${title} ${content}`);
});

it('S1 S2 S13 S35 S36 S40 S41 S49 changes only the glyph by tone and follows the accessible theme', async () => {
  const animation = jest.spyOn(Animated, 'timing');
  const view = await renderOverlay(toast());
  expect(styles(screen.getByText(content)).fontWeight).toBe(500);
  const bg = styles(surface()).backgroundColor;
  const neutral = hosts('RNSVGPath')[0]?.props.fill;
  await view.rerender(overlayTheme(toast({ tone: 'success' })));
  expect(styles(surface()).backgroundColor).toBe(bg);
  expect(hosts('RNSVGPath')[0]?.props.fill).not.toEqual(neutral);
  await view.rerender(overlayTheme(toast({ tone: 'unspecified' })));
  expect(hosts('RNSVGPath')[0]?.props.fill).toEqual(neutral);
  await expectProfilePaint(view, toast(), 'ki-toast-bg', () => styles(surface()).backgroundColor);
  expect(styles(surface()).borderWidth).toBeGreaterThan(0);
  expect(styles(surface()).boxShadow).toBeDefined();
  expect(animation).not.toHaveBeenCalled();
});

it('S47 S48 shares default dismiss ink and uses the pilot quaternary control paint', async () => {
  const sample = (
    <>
      <KiAlert dismissible dismissLabel="Dismiss alert">
        {content}
      </KiAlert>
      {toast({ dismissLabel: 'Dismiss toast' })}
      <KiIconButton label="Quaternary" variant="quaternary" size="xs" />
    </>
  );
  const view = await renderOverlay(sample);
  const ink = () =>
    hosts('RNSVGSvgView')
      .filter((node) => node.props.color !== undefined)
      .map((node) => paint(node.props.color));
  const baseline = ink();
  expect(baseline[0]).toBe(baseline[1]);
  const paintFor = (name: string) =>
    styles(first(action(name).queryAll((node) => styles(node).borderWidth !== undefined)));
  expect(paintFor('Dismiss toast')).toEqual(paintFor('Quaternary'));
  const rest = paintFor('Dismiss toast');
  await fireEvent(action('Dismiss toast'), 'pointerEnterCapture', {
    nativeEvent: { pointerType: 'mouse' },
  });
  expect(paintFor('Dismiss toast')).not.toEqual(rest);
  await fireEvent(action('Quaternary'), 'pointerEnterCapture', {
    nativeEvent: { pointerType: 'mouse' },
  });
  expect(paintFor('Dismiss toast')).toEqual(paintFor('Quaternary'));
  await fireEvent(action('Dismiss toast'), 'pointerLeaveCapture', {
    nativeEvent: { pointerType: 'mouse' },
  });
  await fireEvent(action('Quaternary'), 'pointerLeaveCapture', {
    nativeEvent: { pointerType: 'mouse' },
  });
  await fireEvent(action('Dismiss toast'), 'pressIn');
  await fireEvent(action('Quaternary'), 'pressIn');
  expect(paintFor('Dismiss toast')).toEqual(paintFor('Quaternary'));
  await view.rerender(overlayTheme(sample, { tokens: { 'ki-toast-dismiss-fg': '#111177' } }));
  expect(ink()[0]).toBe(baseline[0]);
  expect(ink()[1]).not.toBe(baseline[1]);
});

it('S39 paints a token gradient and heading font over the raised toast on Android 27', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
  await renderOverlay(toast({ duration: 0 }), {
    tokens: {
      'ki-toast-bg-image': gradient,
      'ki-toast-bg': '#223344',
      'ki-toast-heading-font-family': 'serif',
      'ki-toast-shadow': [
        {
          offsetX: 0,
          offsetY: 3,
          blurRadius: 8,
          spreadDistance: 0,
          color: '#000000',
          inset: false,
        },
      ],
    },
  });
  const shell = first(hosts('View').filter((node) => styles(node).backgroundColor === '#223344'));
  expect(styles(shell)).toMatchObject({
    experimental_backgroundImage: backgroundImage,
    elevation: 8,
  });
  expect(screen.getByText(title)).toHaveStyle({ fontFamily: 'serif' });
});

it('S42 keeps an info icon and a visible edge in increased contrast', async () => {
  await renderOverlay(toast({ tone: 'info', duration: 0 }), { theme: increasedTheme });
  const style = styles(surface());
  const page = increasedTheme().tokens['ki-surface-base'];
  expect(Number(style.borderWidth)).toBeGreaterThan(0);
  expect(
    formContrast(String(style.borderColor), String(style.backgroundColor), page),
  ).toBeGreaterThanOrEqual(3);
  expect(
    formContrast(
      brushColor(hosts('RNSVGPath')[0]?.props.fill),
      String(style.backgroundColor),
      page,
    ),
  ).toBeGreaterThanOrEqual(3);
});

it('S22 retains the heading hierarchy and lets the action share or wrap its message row', async () => {
  await renderOverlay(
    toast({ action: <Pressable accessibilityRole="button" accessibilityLabel="Undo" /> }),
  );
  const live = status();
  expect(action('Undo').parent).toBe(live.parent);
  expect(styles(live.parent ?? live)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
  expect(Number(styles(screen.getByText(title)).fontSize)).toBeGreaterThan(
    Number(styles(screen.getByText(content)).fontSize),
  );
  expect(styles(screen.getByText(title)).lineHeight).toBe(24);
  expect(styles(screen.getByText(content)).lineHeight).toBe(20);
});
