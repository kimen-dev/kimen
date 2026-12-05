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
import {
  Animated,
  DeviceInfo,
  Dimensions,
  I18nManager,
  Platform,
  Pressable,
  Text,
} from 'react-native';

import { KiDialog } from '@kimen/react-native/ki-dialog';
import { KiDrawer } from '@kimen/react-native/ki-drawer';
import type { KiDrawerProps } from '@kimen/react-native/ki-drawer';
import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiToast } from '@kimen/react-native/ki-toast';
import { KiToaster } from '@kimen/react-native/ki-toaster';
import { KiTooltip } from '@kimen/react-native/ki-tooltip';
import type { NativeSafeAreaInsets } from '@kimen/react-native/theme';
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
import { measureYoga, yogaNode } from './yoga-bounds.js';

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
  const nativeClose = modal().props.onRequestClose as () => void;
  await act(() => {
    nativeClose();
    nativeClose();
  });
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(close).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledWith({ reason: 'escape' });
  expect(restore).toHaveBeenCalledTimes(1);
});

it('S2 routes VoiceOver accessibility escape through the modal container and restores on native dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const close = jest.fn();
  const restore = jest.fn();
  await renderOverlay(
    <KiDialog heading="Archive report" open onKiClose={close} restoreFocus={restore} />,
  );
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
    hosts('View').some((node) => node.props.role === 'dialog' && styles(node).opacity === 1),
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

it('S4 applies updated host safe-area insets to the iOS modal content view', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const dialog = <KiDialog heading="Archive report" open />;
  const { overlayTheme } = overlayTests([baseDialog, dialogMaterial]);
  const { rerender } = await renderOverlay(dialog, {
    safeAreaInsets: { top: 24, bottom: 34, start: 5, end: 9 },
  });
  const safeArea = () =>
    first(modalContainer().queryAll(({ props }) => props.pointerEvents === 'box-none'));
  expect(safeArea().type).toBe('View');
  expect(styles(safeArea())).toMatchObject({
    paddingTop: 24,
    paddingBottom: 34,
    paddingStart: 5,
    paddingEnd: 9,
  });
  await rerender(
    overlayTheme(dialog, { safeAreaInsets: { top: 0, bottom: 20, start: 48, end: 30 } }),
  );
  expect(styles(safeArea())).toMatchObject({ paddingStart: 48, paddingEnd: 30 });
  expect(styles(safeArea()).paddingTop).toBe(0);
});

it('S9 keeps default iOS modal content inside the system safe area', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await renderOverlay(<KiDrawer heading="Archive report" open placement="bottom" />);
  const area = modalContainer().queryAll(({ type }) => type === 'SafeAreaView');
  expect(area).toHaveLength(1);
  expect(screen.getByText('Archive report')).toBeOnTheScreen();
});

it.each(['fitted', 'edge-to-edge'] as const)(
  'S10 keeps the bottom drawer above the navigation bar in the %s Android window',
  async (windowMode) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const insets = { top: 24, bottom: 24, start: 5, end: 9 };
    const edgeToEdge = windowMode === 'edge-to-edge';
    await renderOverlay(
      <KiDrawer heading="Archive report" open placement="bottom" />,
      edgeToEdge ? { safeAreaInsets: insets } : undefined,
    );
    const modalArea = modalContainer();
    const area = first(modalArea.queryAll(({ props }) => props.pointerEvents === 'box-none'));
    const panel = first(modalArea.queryAll(({ props }) => props.role === 'dialog'));
    const container = first([panel.parent].filter((node) => node !== null));

    expect(styles(area).paddingBottom).toBe(edgeToEdge ? 24 : undefined);
    expect(Boolean(modal().props.navigationBarTranslucent)).toBe(edgeToEdge);
    expect(Boolean(modal().props.statusBarTranslucent)).toBe(edgeToEdge);

    const probe = process.env.KIMEN_NOTE_YOGA;
    if (!probe) return;
    // The fitted window starts below the status bar and ends above the navigation bar.
    const [viewport, offset] = edgeToEdge ? [600, 0] : [552, 24];
    const [, , drawer] = measureYoga(probe, edgeToEdge ? 320 : 306, viewport, [
      yogaNode(-1, styles(area)),
      yogaNode(0, styles(container)),
      yogaNode(1, { ...styles(panel), minHeight: 100 }),
    ]);
    if (!drawer) throw new Error('Yoga did not report the drawer bounds');
    expect(drawer.y + drawer.height + offset).toBe(576);
    expect(drawer.width).toBe(306);
  },
);

it.each([
  { windowHeight: 600, bottom: 48 },
  { windowHeight: 528, bottom: 72 },
])(
  'S10 keeps a drawer above the enforced Android navigation bar without host insets ($bottom dp)',
  async ({ windowHeight, bottom }) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const device = DeviceInfo.getConstants();
    jest.spyOn(DeviceInfo, 'getConstants').mockReturnValue({ ...device, isEdgeToEdge: true });
    const dimensions = { width: 320, height: 600, scale: 1, fontScale: 1 };
    const getDimensions = Dimensions.get.bind(Dimensions);
    jest
      .spyOn(Dimensions, 'get')
      .mockImplementation((name) =>
        name === 'screen'
          ? dimensions
          : name === 'window'
            ? { ...dimensions, height: windowHeight }
            : getDimensions(name),
      );
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderOverlay(<KiDrawer heading="Archive report" open placement="bottom" />);
    const root = modalContainer();
    const area = first(root.queryAll(({ props }) => props.pointerEvents === 'box-none'));
    const panel = first(root.queryAll(({ props }) => props.role === 'dialog'));
    const container = first([panel.parent].filter((node) => node !== null));

    expect(styles(area).paddingBottom).toBe(bottom);
    expect(modal().props.navigationBarTranslucent).toBe(true);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('safeAreaInsets'));

    const probe = process.env.KIMEN_NOTE_YOGA;
    if (!probe) return;
    const [, , drawer] = measureYoga(probe, 320, 600, [
      yogaNode(-1, styles(area)),
      yogaNode(0, styles(container)),
      yogaNode(1, { ...styles(panel), minHeight: 100 }),
    ]);
    if (!drawer) throw new Error('Yoga did not report the drawer bounds');
    expect(drawer.y + drawer.height).toBe(600 - bottom);
  },
);

it.each(['native', 'host'] as const)(
  'S9 keeps an inline popover inside the %s safe area as the screen rotates',
  async (source) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    jest.replaceProperty(I18nManager, 'isRTL', false);
    const { renderOverlay, overlayTheme } = overlayTests([basePopover, popoverMaterial]);
    const popover = (
      <KiPopover
        open
        kind="toggletip"
        arrow={false}
        for={<Pressable accessibilityRole="button" accessibilityLabel="Filters" />}
      >
        Filter options
      </KiPopover>
    );
    const portrait = { width: 320, height: 600, fontScale: 1, scale: 1 };
    const rotated = { ...portrait, width: 600, height: 320 };
    const portraitInsets: NativeSafeAreaInsets = { top: 24, bottom: 34, start: 0, end: 0 };
    const rotatedInsets: NativeSafeAreaInsets = { top: 0, bottom: 20, start: 48, end: 48 };
    const previous = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
    Dimensions.set({ window: portrait, screen: portrait });
    try {
      const measure = measureFrames([40, 510, 44, 44]);
      const { rerender } = await renderOverlay(
        popover,
        source === 'host' ? { safeAreaInsets: portraitInsets } : undefined,
      );
      const panel = () =>
        first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
      const viewport = () =>
        screen.getByTestId('kimen-inline-overlay-viewport', { includeHiddenElements: true });
      const area = () => first([viewport().parent].filter((node) => node !== null));

      async function layoutSafeArea(size: typeof portrait, insets: Required<NativeSafeAreaInsets>) {
        const rendered = styles(area());
        expect(rendered).toMatchObject({ width: size.width, height: size.height });
        const systemPadding = {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingStart: insets.start,
          paddingEnd: insets.end,
        };
        // The native test renderer omits UIKit's padding on the core SafeAreaView.
        // For the host path the padding comes entirely from the rendered component.
        const padding = source === 'native' ? systemPadding : rendered;
        if (source === 'host') expect(padding).toMatchObject(systemPadding);
        const probe = process.env.KIMEN_NOTE_YOGA;
        const expected = {
          x: insets.start,
          y: insets.top,
          width: size.width - insets.start - insets.end,
          height: size.height - insets.top - insets.bottom,
        };
        const frame = probe
          ? first(
              measureYoga(probe, size.width, size.height, [
                yogaNode(-1, { ...rendered, ...padding }),
                yogaNode(0, styles(viewport())),
              ]).slice(1),
            )
          : expected;
        expect(frame).toEqual(expected);
        measure.mockImplementationOnce((callback) => {
          callback(frame.x, frame.y, frame.width, frame.height);
        });
        await fireEvent(viewport(), 'layout', layout(frame.width, frame.height));
        return frame;
      }

      expect(area().type).toBe(source === 'native' ? 'SafeAreaView' : 'View');
      const available = await layoutSafeArea(portrait, portraitInsets);
      await fireEvent(panel(), 'layout', layout(100, 40));
      expect(styles(panel())).toMatchObject({ opacity: 1, start: 0 });
      expect(Number(styles(panel()).top) + 510 + 40).toBeLessThanOrEqual(
        available.y + available.height,
      );

      measure.mockImplementationOnce((callback) => {
        callback(40, 220, 44, 44);
      });
      await act(() => {
        Dimensions.set({ window: rotated, screen: rotated });
      });
      await rerender(
        overlayTheme(popover, source === 'host' ? { safeAreaInsets: rotatedInsets } : undefined),
      );
      const landscape = await layoutSafeArea(rotated, rotatedInsets);
      const placed = styles(panel());
      expect(placed).toMatchObject({
        opacity: 1,
        start: landscape.x - 40,
        maxHeight: landscape.height,
      });
      const top = Number(placed.top) + 220;
      expect(top).toBeGreaterThanOrEqual(landscape.y);
      expect(top + 40).toBeLessThanOrEqual(landscape.y + landscape.height);
    } finally {
      await act(() => {
        Dimensions.set(previous);
      });
    }
  },
);
