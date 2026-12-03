// @native:ki-notification
// @native:ki-notification-center
// @spec:198-ki-notification-center
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';
import { tokens as notificationCenterBase } from '@kimen/react-native/theme/onmars/ki-notification-center';
import { tokens as notificationCenterMd } from '@kimen/react-native/theme/material3/ki-notification-center';
import { compositeTests } from './composite-support.js';
import { action, modal, styles } from './overlay-support.js';

import { AccessibilityInfo, Platform, Pressable } from 'react-native';
import { first, hosts } from './overlay-support.js';

const { renderOverlay } = compositeTests([notificationCenterBase, notificationCenterMd]);

it('S4 lets the hardware keyboard activate a visible secondary button without a second screen-reader action', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const select = jest.fn();
  await renderOverlay(
    <KiNotificationCenter
      open
      onKiSelect={select}
      items={[
        {
          id: 'release',
          title: 'Release',
          read: false,
          actions: [{ id: 'retry', label: 'Retry' }],
        },
      ]}
    />,
  );
  const retry = first(
    hosts('View').filter(
      ({ props }) =>
        props.accessibilityLabel === 'Retry' ||
        (typeof props.onClick === 'function' &&
          props.accessible === false &&
          props.focusable === false &&
          Number(styles({ props }).minHeight) >= 44),
    ),
  );
  expect(retry.props).toMatchObject({ focusable: true, accessible: false });
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  expect(action('Release, unread').props.accessibilityActions).toEqual([
    expect.objectContaining({ label: 'Retry' }),
  ]);
  await fireEvent(retry, 'focus');
  expect(retry.queryAll((node) => Number(styles(node).borderWidth) > 0).length).toBeGreaterThan(0);
  await fireEvent(retry, 'click', { currentTarget: retry, target: retry, nativeEvent: {} });
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith({ id: 'release', value: 'retry' });
});

it('S7 restores screen-reader focus to the external bell after the native modal dismisses', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const tag = 484;
  await renderOverlay(
    <KiNotificationCenter
      for={
        <Pressable
          ref={(node) => {
            if (node) Object.defineProperty(node, 'canonical', { value: { nativeTag: tag } });
          }}
          accessibilityRole="button"
          accessibilityLabel="Activity"
        />
      }
    />,
  );
  await fireEvent.press(action('Activity'));
  await fireEvent(modal(), 'requestClose');
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(focus).toHaveBeenLastCalledWith(tag);
});

it('S4 paints a focused notification row with the custom surface-s3 pressed fill', async () => {
  jest.useFakeTimers();
  const surface = '#594322';
  const genericLayer = '#22344b';
  await renderOverlay(
    <KiNotificationCenter open items={[{ id: 'release', title: 'Release', read: false }]} />,
    {
      tokens: { 'ki-surface-s3': surface, 'ki-state-layer-pressed': genericLayer },
    },
  );
  const row = action('Release, unread');
  const restingFill = styles(row).backgroundColor;
  await fireEvent(row, 'focus');
  const strokes = () =>
    row.queryAll(
      (node) =>
        node.type === 'View' &&
        node.props.pointerEvents === 'none' &&
        Number(styles(node).borderWidth) > 0,
    );
  expect(strokes()).toHaveLength(2);
  await fireEvent(row, 'responderGrant', {
    persist: jest.fn(),
    currentTarget: { measure: jest.fn() },
    nativeEvent: {},
  });

  expect(styles(row).backgroundColor).toBe(surface);
  expect(strokes()).toHaveLength(3);
  expect(row.queryAll((node) => styles(node).backgroundColor === genericLayer)).toHaveLength(0);
  await fireEvent(row, 'responderTerminate', { persist: jest.fn(), nativeEvent: {} });
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(styles(row).backgroundColor).toBe(restingFill);
});
