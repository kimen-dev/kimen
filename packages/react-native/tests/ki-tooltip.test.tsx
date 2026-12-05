// @native:ki-tooltip
// @spec:013-ki-tooltip
import { tokens as baseTooltip } from '@kimen/react-native/theme/onmars/ki-tooltip';
import { tokens as tooltipMaterial } from '@kimen/react-native/theme/material3/ki-tooltip';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';
import { BackHandler, I18nManager, Platform, Pressable, Text } from 'react-native';

import { KiDialog } from '@kimen/react-native/ki-dialog';
import { tokens as baseDialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as dialogMaterial } from '@kimen/react-native/theme/material3/ki-dialog';
import { KiTooltip } from '@kimen/react-native/ki-tooltip';
import type { KiTooltipProps } from '@kimen/react-native/ki-tooltip';
import {
  action,
  layout,
  material,
  measureFrames,
  modal,
  overlayTests,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = overlayTests([baseTooltip, tooltipMaterial]);

const trigger = (onPress?: () => void) => (
  <Pressable accessibilityRole="button" accessibilityLabel="Graph" onPress={onPress}>
    <Text>Graph</Text>
  </Pressable>
);
const hint = 'Times use UTC.';
const preview = () => screen.getByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
const hasPreview = () =>
  screen.queryByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
const tooltip = (props: KiTooltipProps = {}) => (
  <KiTooltip label={hint} {...props}>
    {trigger()}
  </KiTooltip>
);

it('S1 S2 S4 S6 S7 S8 preserves tap, exposes the hint and hides the duplicate preview after release', async () => {
  jest.useFakeTimers();
  const tap = jest.fn();
  await renderOverlay(<KiTooltip label={hint}>{trigger(tap)}</KiTooltip>);
  await fireEvent.press(action('Graph'));
  expect(tap).toHaveBeenCalledTimes(1);
  expect(action('Graph').props.accessibilityHint).toBe(hint);
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(preview().props.accessibilityElementsHidden).toBe(true);
  expect(tap).toHaveBeenCalledTimes(1);
  await fireEvent(action('Graph'), 'pressOut');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(hasPreview()).toBeNull();
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  await fireEvent(action('Graph'), 'blur');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(hasPreview()).toBeNull();
});

it('S5 handles Android Back without claiming the iOS hardware Escape key', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const back = jest.spyOn(BackHandler, 'addEventListener');
  await renderOverlay(tooltip());
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(hasPreview()).not.toBeNull();
  const callback = back.mock.calls.at(-1)?.[1];
  expect(callback).toBeDefined();
  await act(() => {
    expect(callback?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true);
  });
  expect(hasPreview()).toBeNull();
});

it('S13 omits blank hints and describes only direct text for a rich tooltip', async () => {
  const view = await renderOverlay(tooltip({ label: '  ' }));
  expect(action('Graph').props.accessibilityHint).toBeUndefined();
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(hasPreview()).toBeNull();
  await view.rerender(
    overlayTheme(
      <KiTooltip for={trigger()} heading="Time zone">
        All times are UTC.<Text>Ignored control</Text>
      </KiTooltip>,
    ),
  );
  expect(action('Graph').props.accessibilityHint).toBe('Time zone All times are UTC.');
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(screen.getByText('Time zone', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S3 S9 S10 S11 S14 S17 uses the default placement and recent measurement in the current theme and direction', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  measureFrames([30, 200, 36, 24]);
  const view = await renderOverlay(tooltip({ placement: 'unknown' as 'top' }));
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  await fireEvent(preview(), 'layout', layout(56, 20));
  const color = styles(preview()).backgroundColor;
  expect(Number(styles(preview()).top)).toBeLessThan(0);
  expect(styles(preview()).opacity).toBe(1);
  await view.rerender(
    overlayTheme(tooltip({ placement: 'end' }), { theme: material, scheme: 'dark' }),
  );
  expect(styles(preview()).backgroundColor).not.toBe(color);
  expect(styles(preview()).start).toBeDefined();
  expect(styles(preview()).opacity).toBe(1);
});

it('a real press sequence invokes either long press or tap', async () => {
  jest.useFakeTimers();
  const tap = jest.fn();
  const hold = jest.fn();
  await renderOverlay(
    <KiTooltip label={hint}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Graph"
        onPress={tap}
        onLongPress={hold}
      />
    </KiTooltip>,
  );
  const user = userEvent.setup();
  await user.longPress(action('Graph'));
  expect(hold).toHaveBeenCalledTimes(1);
  expect(tap).not.toHaveBeenCalled();
  await user.press(action('Graph'));
  expect(tap).toHaveBeenCalledTimes(1);
});

it('S16 the Android modal dismisses a tooltip first and stays open until the next Back', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const close = jest.fn();
  const { renderOverlay } = overlayTests(
    [baseTooltip, tooltipMaterial],
    [baseDialog, dialogMaterial],
  );
  await renderOverlay(
    <KiDialog open heading="Review" onKiClose={close}>
      {tooltip()}
    </KiDialog>,
  );
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(hasPreview()).not.toBeNull();
  await fireEvent(modal(), 'requestClose');
  expect(hasPreview()).toBeNull();
  expect(action('Graph')).toBeOnTheScreen();
  expect(close).not.toHaveBeenCalled();
  await fireEvent(modal(), 'requestClose');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(close).toHaveBeenCalledTimes(1);
});

it('S5 S15 dismisses a visible hint through the trigger’s named VoiceOver action', async () => {
  await renderOverlay(tooltip({ closeLabel: 'Hide help' }));
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(action('Graph')).toHaveProp('accessibilityActions', [
    { name: 'dismiss', label: 'Hide help' },
  ]);
  await fireEvent(action('Graph'), 'accessibilityAction', {
    nativeEvent: { actionName: 'dismiss' },
  });
  expect(hasPreview()).toBeNull();
  expect(action('Graph')).toBeOnTheScreen();
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  await fireEvent(action('Graph'), 'accessibilityEscape');
  expect(hasPreview()).toBeNull();
});
