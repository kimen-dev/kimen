// @native:ki-toast
// @spec:049-ki-toast
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { GestureResponderEvent } from 'react-native';
import { Pressable } from 'react-native';

import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiToast } from '@kimen/react-native/ki-toast';
import { tokens as popoverMaterial } from '@kimen/react-native/theme/material3/ki-popover';
import { tokens as toastMaterial } from '@kimen/react-native/theme/material3/ki-toast';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as toast } from '@kimen/react-native/theme/onmars/ki-toast';
import { action, overlayTests } from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests(
  [popover, popoverMaterial],
  [toast, toastMaterial],
);
const fabricTap = { nativeEvent: {}, defaultPrevented: false };
const nativePress = {
  nativeEvent: { changedTouches: [{ identifier: 17 }] },
  target: 1,
  currentTarget: 1,
};

it.each([
  [
    'declared event parameter',
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Model an authored handler that declares and ignores its event.
    (_event: GestureResponderEvent): undefined => undefined,
  ],
  [
    'rest event parameter',
    (...events: [GestureResponderEvent]) => events[0].nativeEvent.changedTouches[0]?.identifier,
  ],
  ['zero arguments', (): undefined => undefined],
] as const)(
  'S10 leaves Fabric activation on the native button with %s',
  async (_signature, handler) => {
    const authored = jest.fn(handler);
    const close = jest.fn();
    await renderOverlay(
      <KiToast
        heading="Draft deleted"
        onKiDismiss={close}
        action={
          <Pressable accessibilityRole="button" accessibilityLabel="Undo" onPress={authored} />
        }
      />,
    );
    const button = action('Undo');
    await fireEvent(button, 'accessibilityTap', fabricTap);
    expect(authored).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(button.props.onAccessibilityTap).toBeUndefined();

    await fireEvent(button, 'click', nativePress);
    expect(authored.mock.calls).toEqual([[nativePress]]);
    expect(close).toHaveBeenCalledWith({ reason: 'action' });
  },
);

it('verification 1 a Fabric accessibility tap never delivers empty touch data to a toast action', async () => {
  const undo = jest.fn();
  const onPress = jest.fn(({ nativeEvent }: GestureResponderEvent) => {
    undo(nativeEvent.changedTouches[0]?.identifier);
  });
  const close = jest.fn();
  const sample = (onAccessibilityTap?: () => void) => (
    <KiToast
      heading="Draft deleted"
      onKiDismiss={close}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo"
          onPress={onPress}
          onAccessibilityTap={onAccessibilityTap}
        />
      }
    />
  );
  const view = await renderOverlay(sample());
  await fireEvent(action('Undo'), 'accessibilityTap', fabricTap);
  expect(onPress).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
  await view.rerender(overlayTheme(sample(() => undo())));
  await fireEvent(action('Undo'), 'accessibilityTap', fabricTap);
  expect(undo.mock.calls).toEqual([[]]);
  expect(close).toHaveBeenCalledWith({ reason: 'action' });
});

it('verification 1 a Fabric accessibility tap uses the event-free popover trigger path', async () => {
  const activate = jest.fn();
  const onPress = jest.fn(({ nativeEvent }: GestureResponderEvent) => {
    activate(nativeEvent.changedTouches[0]?.identifier);
  });
  const open = jest.fn();
  const sample = (onAccessibilityTap?: () => void) => (
    <KiPopover
      kind="toggletip"
      onKiOpen={open}
      for={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filters"
          onPress={onPress}
          onAccessibilityTap={onAccessibilityTap}
        />
      }
    >
      Options
    </KiPopover>
  );
  const view = await renderOverlay(sample());
  await fireEvent(action('Filters'), 'accessibilityTap', fabricTap);
  expect(open).not.toHaveBeenCalled();
  expect(screen.queryByText('Options', { includeHiddenElements: true })).toBeNull();
  await view.rerender(overlayTheme(sample(() => activate())));
  await fireEvent(action('Filters'), 'accessibilityTap', fabricTap);
  expect(onPress).not.toHaveBeenCalled();
  expect(activate.mock.calls).toEqual([[]]);
  expect(open).toHaveBeenCalledTimes(1);
});

it('keeps Fabric activation on the native popover trigger', async () => {
  const calls: string[] = [];
  await renderOverlay(
    <KiPopover
      onKiOpen={() => {
        calls.push('open');
      }}
      for={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filters"
          onPress={() => {
            calls.push('filter');
          }}
        />
      }
    >
      Options
    </KiPopover>,
  );
  const trigger = action('Filters');
  await fireEvent(trigger, 'accessibilityTap', fabricTap);
  expect(trigger.props.onAccessibilityTap).toBeUndefined();
  expect(calls).toEqual([]);
  await fireEvent(trigger, 'click', nativePress);
  expect(calls).toEqual(['filter', 'open']);
});

it('finding 2 blocks an accessibility-disabled toast action', async () => {
  const undo = jest.fn();
  const close = jest.fn();
  await renderOverlay(
    <KiToast
      heading="Draft deleted"
      onKiDismiss={close}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo"
          accessibilityState={{ disabled: true }}
          onPress={undo}
        />
      }
    />,
  );
  await fireEvent(action('Undo'), 'click', nativePress);
  expect(undo).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});
