// @spec:282-react-native-overlay-primitives
import { tokens as baseDialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as dialogMaterial } from '@kimen/react-native/theme/material3/ki-dialog';
import { tokens as baseDrawer } from '@kimen/react-native/theme/onmars/ki-drawer';
import { tokens as drawerMaterial } from '@kimen/react-native/theme/material3/ki-drawer';
import { tokens as basePopover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as popoverMaterial } from '@kimen/react-native/theme/material3/ki-popover';
import { tokens as baseToast } from '@kimen/react-native/theme/onmars/ki-toast';
import { tokens as toastMaterial } from '@kimen/react-native/theme/material3/ki-toast';
import { tokens as baseToaster } from '@kimen/react-native/theme/onmars/ki-toaster';
import { tokens as toasterMaterial } from '@kimen/react-native/theme/material3/ki-toaster';
import { tokens as baseTooltip } from '@kimen/react-native/theme/onmars/ki-tooltip';
import { tokens as tooltipMaterial } from '@kimen/react-native/theme/material3/ki-tooltip';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Animated, Dimensions, I18nManager, Platform, Pressable, Text } from 'react-native';

import { KiDialog } from '@kimen/react-native/ki-dialog';
import { KiDrawer } from '@kimen/react-native/ki-drawer';
import type { KiDrawerProps } from '@kimen/react-native/ki-drawer';
import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiToast } from '@kimen/react-native/ki-toast';
import { KiToaster } from '@kimen/react-native/ki-toaster';
import { KiTooltip } from '@kimen/react-native/ki-tooltip';
import { anchorPosition } from '../src/overlay-anchor.js';
import {
  action,
  first,
  hosts,
  layout,
  measureFrames,
  modal,
  modalContainer,
  queuedSpeech,
  overlayTests,
  styles,
} from './overlay-support.js';

const { renderOverlay } = overlayTests(
  [baseDialog, dialogMaterial],
  [baseDrawer, drawerMaterial],
  [basePopover, popoverMaterial],
  [baseToast, toastMaterial],
  [baseToaster, toasterMaterial],
  [baseTooltip, tooltipMaterial],
);

it('S1 presents Android Back and hardware Escape as one dismissal request and restores focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const close = jest.fn();
  const restore = jest.fn();
  await renderOverlay(
    <KiDialog heading="Archive report" open onKiClose={close} restoreFocus={restore} />,
  );
  await fireEvent(modal(), 'show');
  const nativeClose = modal().props.onRequestClose as () => void;
  await act(() => {
    nativeClose();
    nativeClose();
  });
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(close).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledWith({ reason: 'escape', openingId: 1 });
  expect(restore).toHaveBeenCalledTimes(1);
});

it('S2 routes VoiceOver accessibility escape through the modal container and restores on native dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const close = jest.fn();
  const restore = jest.fn();
  await renderOverlay(
    <KiDialog heading="Archive report" open onKiClose={close} restoreFocus={restore} />,
  );
  await act(modal().props.onShow as () => void);
  const afterDismiss = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(close).not.toHaveBeenCalled();
  expect(restore).not.toHaveBeenCalled();
  await act(() => {
    afterDismiss();
  });
  expect(restore).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledTimes(1);
});

it('S3 calls the veto synchronously while a drawer is still presented', async () => {
  const close = jest.fn<NonNullable<KiDrawerProps['onKiClose']>>().mockImplementation(() => {
    expect(modal().props.visible).toBe(true);
    return false;
  });
  await renderOverlay(<KiDrawer heading="Edit details" open onKiClose={close} />);
  await fireEvent(modal(), 'show');
  await fireEvent.press(action('Close'));
  expect(close).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledWith({ reason: 'button' });
  expect(modal().props.visible).toBe(true);
});

it('S4 flips and clamps a rendered popup inside the measured safe-area coordinates', async () => {
  const trigger = { x: 155, y: 198, width: 28, height: 20 };
  const panel = { width: 100, height: 60 };
  const usable = { x: 10, y: 20, width: 190, height: 202 };
  const rtl = anchorPosition(trigger, panel, usable, 'bottom-start', 'rtl', 5);
  const ltr = anchorPosition(trigger, panel, usable, 'bottom-start', 'ltr', 5);
  expect(rtl).toMatchObject({ effectivePlacement: 'top-start', start: 17, y: 113 });
  expect(ltr).toMatchObject({ effectivePlacement: 'top-start', start: 90, y: 113 });
  jest.replaceProperty(I18nManager, 'isRTL', true);
  measureFrames([155, 198, 28, 20], [10, 20, 190, 202]);
  await renderOverlay(
    <KiPopover
      open
      arrow={false}
      for={<Pressable accessibilityRole="button" accessibilityLabel="Filters" />}
    >
      Filter options
    </KiPopover>,
    { tokens: { 'ki-popover-gap': 5 } },
  );
  const rendered = first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
  expect(styles(rendered).opacity).toBe(0);
  await fireEvent(rendered, 'layout', layout(panel.width, panel.height));
  expect(
    styles(first(hosts('View').filter((node) => styles(node).boxShadow !== undefined))),
  ).toMatchObject({
    start: rtl.start,
    top: rtl.y,
    opacity: 1,
  });
});

it('S5 long press reveals supplementary information without activating the trigger', async () => {
  const onPress = jest.fn();
  measureFrames([50, 180, 44, 44]);
  await renderOverlay(
    <KiTooltip label="Edits haven’t been saved">
      <Pressable accessibilityRole="button" accessibilityLabel="Edit" onPress={onPress} />
    </KiTooltip>,
    { tokens: { 'ki-tooltip-offset': 6 } },
  );
  expect(action('Edit').props.accessibilityHint).toBe('Edits haven’t been saved');
  await fireEvent(action('Edit'), 'longPress', { defaultPrevented: false });
  const preview = () =>
    screen.getByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
  await fireEvent(preview(), 'layout', layout(110, 30));
  expect(styles(preview())).toMatchObject({ opacity: 1, start: -33, top: -36 });
  expect(
    screen.getByText('Edits haven’t been saved', { includeHiddenElements: true }),
  ).toBeOnTheScreen();
  expect(onPress).not.toHaveBeenCalled();
});

it('S6 announces a toast when it moves out of the visible queue', async () => {
  const announce = queuedSpeech();
  await renderOverlay(
    <KiToaster max={1}>
      <KiToast key="queued" heading="Draft ready">
        Continue editing
      </KiToast>
      <KiToast key="active" heading="Backup complete" dismissLabel="Dismiss backup" />
    </KiToaster>,
  );
  expect(announce).toHaveBeenCalledTimes(1);
  expect(announce).toHaveBeenCalledWith('Backup complete', { queue: true });
  await fireEvent.press(action('Dismiss backup'));
  expect(announce).toHaveBeenLastCalledWith('Draft ready Continue editing', { queue: true });
});

it('S7 reduced motion uses the final layout without running a transition', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  await renderOverlay(<KiDialog heading="Confirm" open />);
  expect(timing).not.toHaveBeenCalled();
  expect(
    hosts('View').some((node) => node.props.role === 'dialog' && (styles(node).opacity ?? 1) === 1),
  ).toBe(true);
});

it('S8 lets a long heading wrap at 200 percent while the body stays in a scroll view', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 300, height: 600, scale: 1, fontScale: 2 });
  const title = 'Review the account before removing all of its permissions';
  await renderOverlay(
    <KiDialog heading={title} open>
      <Text>Access history</Text>
    </KiDialog>,
  );
  expect(screen.getByText(title).props.numberOfLines).toBeUndefined();
  expect(screen.getByText(title).props.allowFontScaling).not.toBe(false);
  expect(
    screen.container.queryAll(({ props }) => props.keyboardShouldPersistTaps === 'handled'),
  ).toHaveLength(1);
  expect(screen.getByText('Access history')).toBeOnTheScreen();
});
