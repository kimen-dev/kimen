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

it('finding 2 performs the authored toast action once before dismissal on accessibility tap', async () => {
  const calls: string[] = [];
  await renderOverlay(
    <KiToast
      heading="Draft deleted"
      onKiDismiss={({ reason }) => {
        calls.push(reason);
      }}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo"
          onPress={() => {
            calls.push('undo');
          }}
        />
      }
    />,
  );
  await fireEvent(action('Undo'), 'accessibilityTap');
  expect(calls).toEqual(['undo', 'action']);
});

it('finding 2 performs the authored popover action once before opening on accessibility tap', async () => {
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
  await fireEvent(action('Filters'), 'accessibilityTap');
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
  await fireEvent(action('Undo'), 'accessibilityTap');
  expect(undo).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});
