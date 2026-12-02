import { expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';
import { Pressable } from 'react-native';

import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiToast } from '@kimen/react-native/ki-toast';
import { tokens as popoverMaterial } from '@kimen/react-native/theme/material3/ki-popover';
import { tokens as toastMaterial } from '@kimen/react-native/theme/material3/ki-toast';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as toast } from '@kimen/react-native/theme/onmars/ki-toast';
import { action, overlayTests } from './overlay-support.js';

const { renderOverlay } = overlayTests([popover, popoverMaterial], [toast, toastMaterial]);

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
