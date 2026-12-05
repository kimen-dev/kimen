// @spec:283-react-native-overlay-composites
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Animated, Dimensions, LayoutAnimation, Platform } from 'react-native';

import { KiConfirmation } from '@kimen/react-native/ki-confirmation';
import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';
import { KiShowMore } from '@kimen/react-native/ki-show-more';
import { tokens as menuBase } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuMd } from '@kimen/react-native/theme/material3/ki-menu';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { tokens as fabMenuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as fabMenuMd } from '@kimen/react-native/theme/material3/ki-fab-menu';
import { tokens as fabMenuItemBase } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as fabMenuItemMd } from '@kimen/react-native/theme/material3/ki-fab-menu-item';
import { tokens as confirmationBase } from '@kimen/react-native/theme/onmars/ki-confirmation';
import { tokens as confirmationMd } from '@kimen/react-native/theme/material3/ki-confirmation';
import { tokens as checkboxBase } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as checkboxMd } from '@kimen/react-native/theme/material3/ki-checkbox';
import { tokens as dialogBase } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as dialogMd } from '@kimen/react-native/theme/material3/ki-dialog';
import { tokens as notificationCenterBase } from '@kimen/react-native/theme/onmars/ki-notification-center';
import { tokens as notificationCenterMd } from '@kimen/react-native/theme/material3/ki-notification-center';
import { tokens as showMoreBase } from '@kimen/react-native/theme/onmars/ki-show-more';
import { tokens as showMoreMd } from '@kimen/react-native/theme/material3/ki-show-more';
import { state } from './support.js';
import { compositeTests } from './composite-support.js';
import { action, first, hosts, layout, measureFrames, modal, styles } from './overlay-support.js';

const { renderOverlay } = compositeTests(
  [menuBase, menuMd],
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
  [confirmationBase, confirmationMd],
  [checkboxBase, checkboxMd],
  [dialogBase, dialogMd],
  [notificationCenterBase, notificationCenterMd],
  [showMoreBase, showMoreMd],
);

afterEach(() => {
  // React Native supplies a Jest mock here, so restoring spies does not reset its implementation.
  measureFrames().mockReset();
});

it('S1 places a triggerless menu against the bottom of the safe viewport', async () => {
  const get = Dimensions.get.bind(Dimensions);
  jest
    .spyOn(Dimensions, 'get')
    .mockImplementation((target) => ({ ...get(target), width: 320, height: 480 }));
  const measure = measureFrames();
  measure.mockImplementation((callback) => {
    callback(4, 20, 312, 240);
  });
  await renderOverlay(
    <KiMenu open>
      <KiMenuItem>Open</KiMenuItem>
    </KiMenu>,
  );
  expect(screen.getByRole('menuitem', { name: 'Open' })).toBeEnabled();
  const sheet = screen.getByTestId('kimen-composite-sheet');
  const viewport = first(hosts('View').filter((node) => node.children.includes(sheet)));
  await fireEvent(viewport, 'layout', layout(312, 240));
  const bounds = styles(sheet);
  const top = 20 + 240 - Number(bounds.bottom) - 120;
  expect(bounds).toMatchObject({ position: 'absolute', bottom: 0 });
  expect(4 + Number(bounds.width)).toBeLessThanOrEqual(316);
  expect(Number(bounds.maxHeight)).toBeLessThanOrEqual(240);
  expect(top).toBeGreaterThanOrEqual(20);
  expect(top + 120).toBe(260);
});

it('S2 completes an Android dismissal once', async () => {
  const platform = jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  try {
    const close = jest.fn();
    await renderOverlay(
      <KiFabMenu label="Add" open onKiClose={close}>
        <KiFabMenuItem>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
    );
    await fireEvent(modal(), 'requestClose');
    await act(() => {
      jest.runOnlyPendingTimers();
    });
    expect(screen.queryByRole('button', { name: 'Close menu' })).toBeNull();
    expect(close).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
    platform.restore();
  }
});

it('S3 keeps accessibility actions on their stable row after grouping', async () => {
  const select = jest.fn();
  await renderOverlay(
    <KiNotificationCenter
      open
      items={[
        {
          id: 'release',
          title: 'Release',
          read: false,
          group: 'Today',
          actions: [{ id: 'archive', label: 'Archive' }],
        },
        {
          id: 'build',
          title: 'Build',
          read: false,
          group: 'Today',
          actions: [
            { id: 'undo', label: 'Undo' },
            { id: 'archive', label: 'Archive' },
          ],
        },
      ]}
      onKiSelect={select}
    />,
  );
  await fireEvent(action('Build, unread'), 'accessibilityAction', {
    nativeEvent: { actionName: 'kimen.action.1' },
  });
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith({ id: 'build', value: 'archive' });
});

it('S4 expands disclosure without requesting platform animation in reduced motion', async () => {
  const animate = jest.spyOn(LayoutAnimation, 'configureNext');
  try {
    await renderOverlay(
      <KiShowMore variant="code" lines={1}>
        {'first\nsecond'}
      </KiShowMore>,
    );
    await fireEvent.press(action('Show all 2 lines'));
    expect(state(action('Show less')).expanded).toBe(true);
    expect(animate).not.toHaveBeenCalled();
  } finally {
    animate.mockRestore();
  }
});

it('S5 shows the pilot loading affordance and rejects repeat decision activations', async () => {
  const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
  jest.spyOn(Animated, 'timing').mockReturnValue({ start, stop: jest.fn(), reset: jest.fn() });
  const approve = jest.fn();
  await renderOverlay(
    <KiConfirmation
      heading="Publish?"
      action="publish"
      approveLabel="Publish"
      denyLabel="Keep draft"
      onKiApprove={approve}
    />,
    { motion: true },
  );
  await fireEvent(action('Publish'), 'accessibilityTap');
  expect(screen.getByRole('button', { busy: true })).toBeDisabled();
  await fireEvent(screen.getByRole('button', { busy: true }), 'accessibilityTap');
  expect(approve).toHaveBeenCalledTimes(1);
});

it('S6 keeps a 56 dp FAB target above the host inset', async () => {
  await renderOverlay(
    <KiFabMenu label="Compose" position="fixed" bottomInset={32}>
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>,
  );
  const button = action('Compose');
  expect(Number(styles(button).minWidth)).toBeGreaterThanOrEqual(56);
  expect(Number(styles(button).minHeight)).toBeGreaterThanOrEqual(56);

  await fireEvent.press(button);
  const close = action('Close menu');
  expect(Number(styles(close).minWidth)).toBeGreaterThanOrEqual(56);
  expect(Number(styles(close).minHeight)).toBeGreaterThanOrEqual(56);
  expect(styles(close.parent ?? close).paddingBottom).toBe(32);
});
