// @spec:282-react-native-overlay-primitives
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import {
  Animated,
  DeviceInfo,
  Dimensions,
  I18nManager,
  Platform,
  Pressable,
  StatusBar,
  Text,
  TextInput,
} from 'react-native';

import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { KiDialog } from '@kimen/react-native/ki-dialog';
import { KiDrawer } from '@kimen/react-native/ki-drawer';
import type { KiDrawerProps } from '@kimen/react-native/ki-drawer';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiSelect } from '@kimen/react-native/ki-select';
import { KiTimeInput } from '@kimen/react-native/ki-time-input';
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
  measureFramesBy,
  modal,
  modalContainer,
  queuedSpeech,
  overlayTests,
  styles,
} from './overlay-support.js';
import { measureYoga, yogaNode } from './yoga-bounds.js';
import { themeGroups, themeSelector } from './theme-support.js';

const modalContent = () =>
  first(
    modalContainer().queryAll(
      ({ type, props }) => type === 'View' && props.pointerEvents === 'box-none',
    ),
  );

const { renderOverlay, overlayTheme } = overlayTests(
  'ki-dialog',
  'ki-drawer',
  'ki-popover',
  'ki-toast',
  'ki-toaster',
  'ki-tooltip',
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
  expect(rtl).toMatchObject({
    effectivePlacement: 'top-start',
    start: 17,
    y: 113,
    crossAxisCenter: 14,
  });
  expect(ltr).toMatchObject({
    effectivePlacement: 'top-start',
    start: 90,
    y: 113,
    crossAxisCenter: 69,
  });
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
  measureFrames([50, 180, 44, 44], [0, 0, 320, 600]);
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
  await fireEvent(
    screen.getByTestId('kimen-inline-overlay-viewport', { includeHiddenElements: true }),
    'layout',
    layout(320, 600),
  );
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

it('S4 S14 applies updated host safe-area insets above and below a centred iOS dialog', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const dialog = <KiDialog heading="Archive report" open />;
  const { overlayTheme } = overlayTests('ki-dialog');
  const { rerender } = await renderOverlay(dialog, {
    safeAreaInsets: { top: 24, bottom: 34, start: 5, end: 9 },
  });
  const padding = Number(first(themeGroups('onmars', 'ki-dialog')).select({})['ki-dialog-padding']);
  // The view that centres the dialog holds it and carries its padding.
  const frame = () =>
    first(
      modalContainer().queryAll(
        (node) =>
          styles(node).justifyContent === 'center' &&
          node.queryAll(({ props }) => props.role === 'dialog').length > 0,
      ),
    );
  const area = frame();
  // A centred dialog centres in the window, so only the block edges add to its padding.
  expect(styles(area)).toMatchObject({ paddingTop: padding + 24, paddingBottom: padding + 34 });
  expect(styles(area).paddingStart).toBeUndefined();
  expect(styles(area).paddingEnd).toBeUndefined();
  await rerender(
    overlayTheme(dialog, { safeAreaInsets: { top: 0, bottom: 20, start: 48, end: 30 } }),
  );
  expect(frame()).toBe(area);
  expect(styles(area)).toMatchObject({ paddingTop: padding, paddingBottom: padding + 20 });
});

it('S15 fills the window behind a full-screen dialog and keeps its content in the safe area', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await renderOverlay(<KiDialog heading="New event" open fullscreen="always" />, {
    safeAreaInsets: { top: 24, bottom: 34, start: 5, end: 9 },
  });
  const frame = first(modalContainer().queryAll((node) => styles(node).paddingStart === 5));
  expect(frame.queryAll(({ props }) => props.role === 'dialog')).not.toHaveLength(0);
  expect(styles(frame)).toMatchObject({
    paddingTop: 24,
    paddingBottom: 34,
    paddingStart: 5,
    paddingEnd: 9,
  });
  const backdrop = frame.queryAll(
    ({ props }) => props.pointerEvents === 'none' && styles({ props }).position === 'absolute',
  );
  expect(backdrop.length).toBeGreaterThan(0);
  expect(styles(first(backdrop))).toMatchObject({ top: 0, bottom: 0, start: 0, end: 0 });
});

it("S16 opens a picker panel below the field that opened it, at the field's width", async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const { renderOverlay: renderSelect } = overlayTests('ki-select');
  await renderSelect(
    <KiSelect label="Country">
      <KiOption value="es">Spain</KiOption>
      <KiOption value="fr">France</KiOption>
    </KiSelect>,
    { safeAreaInsets: { top: 0, bottom: 0, start: 0, end: 0 } },
  );
  // The field, then the overlay area, in window coordinates.
  measureFrames([24, 120, 300, 48], [0, 0, 390, 700], [0, 0, 390, 700]);
  await fireEvent.press(screen.getByRole('combobox', { name: 'Country' }));
  const placed = modalContainer().queryAll(
    ({ props }) =>
      typeof props.onLayout === 'function' && styles({ props }).position === 'absolute',
  );
  const sheet = first(placed);
  await fireEvent(sheet, 'layout', layout(300, 160));
  expect(styles(sheet)).toMatchObject({ width: 300, start: 24 });
  expect(styles(sheet).opacity).toBeUndefined();
  expect(styles(sheet).top).toBeGreaterThanOrEqual(168);
});

it.each([
  ['ki-date-picker', <KiDatePicker key="date" label="Departure" />, 'Choose date'],
  [
    'ki-time-input',
    <KiTimeInput key="time" label="Time" lang="en-GB" min="09:00" max="10:00" />,
    'Choose time',
  ],
] as const)(
  "S20 opens the %s panel against its whole field, not its icon button, at the field's width",
  async (tag, element, trigger) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { renderOverlay: renderPicker } = overlayTests(tag, 'ki-input');
    await renderPicker(element, { safeAreaInsets: { top: 0, bottom: 0, start: 0, end: 0 } });
    // The icon button sits at the end of a 320 pt field; the overlay area,
    // measured on layout, fills the window.
    measureFramesBy((props) =>
      props.accessibilityRole === 'button'
        ? [300, 120, 44, 44]
        : typeof props.onLayout === 'function'
          ? [0, 0, 390, 700]
          : [24, 120, 320, 44],
    );
    await fireEvent.press(screen.getByRole('button', { name: trigger }));
    const placed = modalContainer().queryAll(
      ({ props }) =>
        typeof props.onLayout === 'function' && styles({ props }).position === 'absolute',
    );
    const sheet = first(placed);
    await fireEvent(sheet, 'layout', layout(320, 300));
    expect(styles(sheet)).toMatchObject({ start: 24, marginStart: 0, marginEnd: 0 });
    expect(styles(sheet).width).toBeGreaterThanOrEqual(320);
    expect(styles(sheet).top).toBeGreaterThanOrEqual(164);
  },
);

it('S20 keeps a time list taller than the screen inside the screen', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const { renderOverlay: renderPicker } = overlayTests('ki-time-input', 'ki-input');
  await renderPicker(<KiTimeInput label="Time" lang="en-GB" />, {
    safeAreaInsets: { top: 0, bottom: 0, start: 0, end: 0 },
  });
  measureFramesBy((props) =>
    props.accessibilityRole === 'button'
      ? [300, 120, 44, 44]
      : typeof props.onLayout === 'function'
        ? [0, 0, 390, 700]
        : [24, 120, 320, 44],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Choose time' }));
  const sheet = first(
    modalContainer().queryAll(
      ({ props }) =>
        typeof props.onLayout === 'function' && styles({ props }).position === 'absolute',
    ),
  );
  // Every half hour of the day: far taller than the 700 pt area.
  await fireEvent(sheet, 'layout', layout(320, 2200));
  expect(styles(sheet)).toMatchObject({ top: 0, height: 700, maxHeight: 700 });
});

it('S20 keeps the whole calendar when the date field is narrower than it', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const { renderOverlay: renderPicker } = overlayTests('ki-date-picker', 'ki-input');
  await renderPicker(<KiDatePicker label="Departure" />, {
    safeAreaInsets: { top: 0, bottom: 0, start: 0, end: 0 },
  });
  measureFramesBy((props) =>
    props.accessibilityRole === 'button'
      ? [180, 120, 44, 44]
      : typeof props.onLayout === 'function'
        ? [0, 0, 390, 700]
        : [24, 120, 200, 44],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Choose date' }));
  const sheet = first(
    modalContainer().queryAll(
      ({ props }) =>
        typeof props.onLayout === 'function' && styles({ props }).position === 'absolute',
    ),
  );
  await fireEvent(sheet, 'layout', layout(360, 300));
  const { start, width } = styles(sheet) as { start: number; width: number };
  // Seven touch-size day columns, at least, and still inside the window.
  expect(width).toBeGreaterThanOrEqual(7 * 44);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(start + width).toBeLessThanOrEqual(390);
});

it('S12 places the first iOS drawer frame inside the native safe area', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await renderOverlay(<KiDrawer heading="Archive report" open placement="bottom" size="100%" />);
  const nativeArea = first(modalContainer().queryAll(({ type }) => type === 'SafeAreaView'));
  const panel = first(modalContainer().queryAll(({ props }) => props.role === 'dialog'));
  expect(nativeArea.queryAll(({ props }) => props.role === 'dialog')).toContain(panel);
  expect(nativeArea.props.onLayout).toBeUndefined();
});

it('S9 keeps the same native safe area and panel through iOS rotation', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const portrait = { width: 320, height: 600, fontScale: 1, scale: 1 };
  const landscape = { ...portrait, width: 600, height: 320 };
  const previous = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
  await act(() => {
    Dimensions.set({ window: portrait, screen: portrait });
  });
  try {
    await renderOverlay(<KiDrawer heading="Report" open placement="start" size="100%" />);
    const area = modalContent();
    const nativeArea = area.parent;
    const panel = first(area.queryAll(({ props }) => props.role === 'dialog'));
    expect(nativeArea?.type).toBe('SafeAreaView');

    await act(() => {
      Dimensions.set({ window: landscape, screen: landscape });
    });
    expect(modalContent()).toBe(area);
    expect(area.parent).toBe(nativeArea);
    expect(first(area.queryAll(({ props }) => props.role === 'dialog'))).toBe(panel);
  } finally {
    await act(() => {
      Dimensions.set(previous);
    });
  }
});

it.each(['system', 'host'] as const)(
  'S11 keeps the edited iOS drawer mounted when its %s inset source changes',
  async (initial) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { overlayTheme } = overlayTests('ki-drawer');
    const focus = jest.fn();
    const blur = jest.fn();
    const hostInsets = { top: 10, bottom: 30, start: 5, end: 9 };
    const settings = { safeAreaInsets: hostInsets };
    const drawer = (
      <KiDrawer heading="Archive report" open placement="bottom">
        <TextInput
          accessibilityLabel="Draft"
          defaultValue="Original"
          onFocus={focus}
          onBlur={blur}
        />
      </KiDrawer>
    );
    const view = await renderOverlay(drawer, initial === 'host' ? settings : undefined);
    const editor = screen.getByLabelText('Draft');
    const overlay = modalContent();
    const nativeArea = overlay.parent;
    await fireEvent(editor, 'focus');
    await fireEvent.changeText(editor, 'Edited draft');
    expect(screen.getByDisplayValue('Edited draft')).toBe(editor);

    await view.rerender(overlayTheme(drawer, initial === 'system' ? settings : undefined));
    expect(modalContent()).toBe(overlay);
    expect(overlay.parent).toBe(nativeArea);
    expect(screen.getByDisplayValue('Edited draft')).toBe(editor);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(blur).not.toHaveBeenCalled();
    if (initial === 'host') {
      expect(styles(overlay)).toMatchObject({ flex: 1 });
      expect(styles(overlay).paddingBottom).toBeUndefined();
    } else {
      expect(styles(overlay)).toMatchObject({
        position: 'absolute',
        paddingTop: 10,
        paddingBottom: 30,
        paddingStart: 5,
        paddingEnd: 9,
      });
    }
    expect(screen.getByDisplayValue('Edited draft')).toBe(editor);
  },
);

it.each(['fitted', 'edge-to-edge'] as const)(
  'S13 keeps Android modal mode and editor identity while updating padding from a %s mount',
  async (mode) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(DeviceInfo, 'getConstants').mockReturnValue({
      ...DeviceInfo.getConstants(),
      isEdgeToEdge: false,
    });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { overlayTheme } = overlayTests('ki-drawer');
    const focus = jest.fn();
    const blur = jest.fn();
    const drawer = (
      <KiDrawer heading="Report" open>
        <TextInput
          accessibilityLabel="Draft"
          defaultValue="Original"
          onFocus={focus}
          onBlur={blur}
        />
      </KiDrawer>
    );
    const firstInsets = { top: 14, bottom: 29, start: 5, end: 9 };
    const nextInsets = { top: 20, bottom: 32, start: 12, end: 15 };
    const translucent = mode === 'edge-to-edge';
    const view = await renderOverlay(drawer, translucent ? { safeAreaInsets: firstInsets } : {});
    const nativeModal = modal();
    const editor = screen.getByLabelText('Draft');
    await fireEvent(editor, 'focus');
    await fireEvent.changeText(editor, 'Edited draft');

    await view.rerender(overlayTheme(drawer, { safeAreaInsets: nextInsets }));
    expect(modal()).toBe(nativeModal);
    expect(nativeModal.props).toMatchObject({
      statusBarTranslucent: translucent,
      navigationBarTranslucent: translucent,
    });
    const area = first(
      modalContainer().queryAll(({ props }) => props.pointerEvents === 'box-none'),
    );
    expect(styles(area).paddingTop).toBe(translucent ? nextInsets.top : undefined);
    expect(styles(area).paddingBottom).toBe(translucent ? nextInsets.bottom : undefined);
    expect(styles(area).paddingStart).toBe(translucent ? nextInsets.start : undefined);
    expect(styles(area).paddingEnd).toBe(translucent ? nextInsets.end : undefined);

    await view.rerender(overlayTheme(drawer));
    expect(nativeModal.props).toMatchObject({
      statusBarTranslucent: translucent,
      navigationBarTranslucent: translucent,
    });
    expect(styles(area).paddingBottom).toBe(translucent ? 48 : undefined);
    expect(screen.getByDisplayValue('Edited draft')).toBe(editor);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(blur).not.toHaveBeenCalled();
  },
);

const barSpacingOverrides = { 'ki-layout-spacing-7xl': 0, 'ki-layout-spacing-14xl': 0 };

const probe = process.env.KIMEN_NOTE_YOGA;
if (probe) {
  it.each(['before', 'during'] as const)(
    'S13 preserves the fitted drawer bounds when host insets arrive %s presentation',
    async (timing) => {
      jest.replaceProperty(Platform, 'OS', 'android');
      jest.spyOn(DeviceInfo, 'getConstants').mockReturnValue({
        ...DeviceInfo.getConstants(),
        isEdgeToEdge: false,
      });
      const { renderOverlay, overlayTheme } = overlayTests('ki-drawer');
      const drawer = (open: boolean) => (
        <KiDrawer heading="Report" open={open} placement="bottom">
          <TextInput accessibilityLabel="Draft" defaultValue="Original" />
        </KiDrawer>
      );
      const fittedHeight = 528;
      const settings = { safeAreaInsets: { top: 24, bottom: 48, start: 0, end: 0 } };
      const view = await renderOverlay(drawer(timing === 'during'));
      if (timing === 'before') {
        await view.rerender(overlayTheme(drawer(false), settings));
        await view.rerender(overlayTheme(drawer(true), settings));
      } else {
        const editor = screen.getByLabelText('Draft');
        await fireEvent(editor, 'focus');
        await fireEvent.changeText(editor, 'Draft in progress');
        await view.rerender(overlayTheme(drawer(true), settings));
        expect(screen.getByDisplayValue('Draft in progress')).toBe(editor);
      }
      const root = modalContainer();
      const area = first(root.queryAll(({ props }) => props.pointerEvents === 'box-none'));
      const panel = first(root.queryAll(({ props }) => props.role === 'dialog'));
      const container = first([panel.parent].filter((node) => node !== null));
      const [, , bounds] = measureYoga(probe, 320, fittedHeight, [
        yogaNode(-1, styles(area)),
        yogaNode(0, styles(container)),
        yogaNode(1, { ...styles(panel), minHeight: 100 }),
      ]);
      if (!bounds) throw new Error('Yoga did not report the drawer bounds');
      expect(bounds.y + bounds.height).toBe(fittedHeight);
      expect(bounds.width).toBe(320);
      expect(modal().props.navigationBarTranslucent).toBe(false);
      expect(modal().props.statusBarTranslucent).toBe(false);
    },
  );

  it.each(['fitted', 'edge-to-edge'] as const)(
    'S10 keeps the bottom drawer above the navigation bar in the %s Android window',
    async (windowMode) => {
      jest.replaceProperty(Platform, 'OS', 'android');
      const insets = { top: 18, bottom: 24, start: 5, end: 9 };
      const edgeToEdge = windowMode === 'edge-to-edge';
      await renderOverlay(
        <KiDrawer heading="Archive report" open placement="bottom" />,
        edgeToEdge ? { safeAreaInsets: insets, tokens: barSpacingOverrides } : undefined,
      );
      const modalArea = modalContainer();
      const area = first(modalArea.queryAll(({ props }) => props.pointerEvents === 'box-none'));
      const panel = first(modalArea.queryAll(({ props }) => props.role === 'dialog'));
      const container = first([panel.parent].filter((node) => node !== null));

      if (edgeToEdge) {
        expect(styles(area)).toMatchObject({
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingStart: insets.start,
          paddingEnd: insets.end,
        });
      } else {
        expect(styles(area).paddingBottom).toBeUndefined();
      }
      expect(Boolean(modal().props.navigationBarTranslucent)).toBe(edgeToEdge);
      expect(Boolean(modal().props.statusBarTranslucent)).toBe(edgeToEdge);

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

  it('S10 fits the exact Android host bounds when a landscape cutout exceeds the fallback', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.replaceProperty(I18nManager, 'isRTL', false);
    jest.spyOn(DeviceInfo, 'getConstants').mockReturnValue({
      ...DeviceInfo.getConstants(),
      isEdgeToEdge: true,
    });
    const dimensions = { width: 600, height: 320, scale: 1, fontScale: 1 };
    jest.spyOn(Dimensions, 'get').mockReturnValue(dimensions);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderOverlay(<KiDrawer heading="Archive report" open placement="bottom" size="100%" />, {
      safeAreaInsets: { top: 14, bottom: 29, start: 64, end: 35 },
    });
    const root = modalContainer();
    const area = first(root.queryAll(({ props }) => props.pointerEvents === 'box-none'));
    const panel = first(root.queryAll(({ props }) => props.role === 'dialog'));
    const container = first([panel.parent].filter((node) => node !== null));
    const [, , drawer] = measureYoga(probe, dimensions.width, dimensions.height, [
      yogaNode(-1, styles(area)),
      yogaNode(0, styles(container)),
      yogaNode(1, styles(panel)),
      yogaNode(2, { height: dimensions.height }),
    ]);
    expect(drawer).toEqual({ x: 64, y: 14, width: 501, height: 277 });
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('safeAreaInsets'));
  });

  it.each([
    { width: 320, height: 600, screenWidth: 320, screenHeight: 600, top: 30 },
    { width: 320, height: 528, screenWidth: 320, screenHeight: 600, top: 30 },
    {
      width: 600,
      height: 320,
      screenWidth: 600,
      screenHeight: 320,
      top: 24,
      placement: 'start' as const,
    },
    {
      width: 600,
      height: 320,
      screenWidth: 600,
      screenHeight: 320,
      top: 24,
      placement: 'end' as const,
    },
    { width: 580, height: 700, screenWidth: 1200, screenHeight: 700, top: 24 },
  ])(
    'S10 keeps a full Android drawer within fallback insets in a $width x $height window at $placement',
    async ({ width, height, screenWidth, screenHeight, top, placement }) => {
      const bottom = 48;
      const inline = width > height ? 48 : 0;
      jest.replaceProperty(Platform, 'OS', 'android');
      jest.replaceProperty(I18nManager, 'isRTL', false);
      jest.replaceProperty(StatusBar, 'currentHeight', width > height ? 0 : top);
      const device = DeviceInfo.getConstants();
      jest.spyOn(DeviceInfo, 'getConstants').mockReturnValue({ ...device, isEdgeToEdge: true });
      const dimensions = { width, height, scale: 1, fontScale: 1 };
      const getDimensions = Dimensions.get.bind(Dimensions);
      jest
        .spyOn(Dimensions, 'get')
        .mockImplementation((name) =>
          name === 'screen'
            ? { ...dimensions, width: screenWidth, height: screenHeight }
            : name === 'window'
              ? dimensions
              : getDimensions(name),
        );
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      await renderOverlay(
        <KiDrawer heading="Archive report" open placement={placement ?? 'bottom'} size="100%" />,
        { tokens: barSpacingOverrides },
      );
      const root = modalContainer();
      const area = first(root.queryAll(({ props }) => props.pointerEvents === 'box-none'));
      const panel = first(root.queryAll(({ props }) => props.role === 'dialog'));
      const container = first([panel.parent].filter((node) => node !== null));

      expect(styles(area)).toMatchObject({
        paddingTop: top,
        paddingBottom: bottom,
        paddingStart: inline,
        paddingEnd: inline,
      });
      expect(modal().props.navigationBarTranslucent).toBe(true);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('exact display cutout bounds'));
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('safeAreaInsets'));

      const [, , drawer] = measureYoga(probe, width, height, [
        yogaNode(-1, styles(area)),
        yogaNode(0, styles(container)),
        yogaNode(1, styles(panel)),
        yogaNode(2, { height }),
      ]);
      if (!drawer) throw new Error('Yoga did not report the drawer bounds');
      expect(drawer).toEqual({
        x: inline,
        y: top,
        width: width - 2 * inline,
        height: height - top - bottom,
      });
    },
  );

  it.each([
    ['system', 'start'],
    ['system', 'end'],
    ['system', 'bottom'],
    ['host', 'start'],
    ['host', 'end'],
    ['host', 'bottom'],
  ] as const)(
    'S9 fills the %s safe area with a %s iOS drawer before and after rotation',
    async (source, placement) => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      jest.replaceProperty(I18nManager, 'isRTL', false);
      const { renderOverlay, overlayTheme } = overlayTests('ki-drawer');
      const drawer = <KiDrawer heading="Archive report" open placement={placement} size="100%" />;
      const portrait = { width: 320, height: 600, fontScale: 1, scale: 1 };
      const rotated = { ...portrait, width: 600, height: 320 };
      const portraitInsets = { top: 24, bottom: 34, start: 0, end: 0 };
      const rotatedInsets = { top: 0, bottom: 20, start: 48, end: 36 };
      const settings = (insets: NativeSafeAreaInsets) =>
        source === 'host' ? { safeAreaInsets: insets } : undefined;
      const previous = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };

      await act(() => {
        Dimensions.set({ window: portrait, screen: portrait });
      });
      try {
        const { rerender } = await renderOverlay(drawer, settings(portraitInsets));
        expect(modal().props.supportedOrientations).toEqual([
          'portrait',
          'portrait-upside-down',
          'landscape',
        ]);

        function checkBounds(insets: NativeSafeAreaInsets, layoutProbe: string) {
          const root = modalContainer();
          const area = modalContent();
          const nativeArea = first([area.parent].filter((node) => node !== null));
          expect(nativeArea.type).toBe('SafeAreaView');
          const panel = first(area.queryAll(({ props }) => props.role === 'dialog'));
          const placement = first([panel.parent].filter((node) => node !== null));
          const { width, height } = Dimensions.get('window');
          // Yoga models the padding supplied by UIKit on the native parent. The
          // host path must fit the supplied snapshot even when the native padding differs.
          const nativePadding =
            source === 'system'
              ? {
                  paddingTop: insets.top,
                  paddingBottom: insets.bottom,
                  paddingStart: insets.start,
                  paddingEnd: insets.end,
                }
              : { paddingTop: 20, paddingBottom: 34, paddingStart: 7, paddingEnd: 15 };
          const [, , , , frame] = measureYoga(layoutProbe, width, height, [
            yogaNode(-1, styles(root)),
            yogaNode(0, { ...styles(nativeArea), ...nativePadding }),
            yogaNode(1, styles(area)),
            yogaNode(2, styles(placement)),
            yogaNode(3, styles(panel)),
            yogaNode(4, { width, height }),
          ]);
          expect(frame).toEqual({
            x: insets.start,
            y: insets.top,
            width: width - insets.start - insets.end,
            height: height - insets.top - insets.bottom,
          });
        }

        checkBounds(portraitInsets, probe);
        await act(() => {
          Dimensions.set({ window: rotated, screen: rotated });
        });
        await rerender(overlayTheme(drawer, settings(rotatedInsets)));
        checkBounds(rotatedInsets, probe);
      } finally {
        await act(() => {
          Dimensions.set(previous);
        });
      }
    },
  );

  it.each(['bottom', 'start', 'end'] as const)(
    'S9 matches the web sizing rule for a %s percentage drawer across rotation',
    async (placement) => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      jest.replaceProperty(I18nManager, 'isRTL', false);
      const { renderOverlay, overlayTheme } = overlayTests('ki-drawer');
      const drawer = <KiDrawer heading="Report" open placement={placement} size="50%" />;
      const portrait = { width: 320, height: 600, fontScale: 1, scale: 1 };
      const landscape = { ...portrait, width: 600, height: 320 };
      const portraitInsets = { top: 24, bottom: 34, start: 5, end: 9 };
      const landscapeInsets = { top: 10, bottom: 20, start: 48, end: 36 };
      const settings = (safeAreaInsets: NativeSafeAreaInsets) => ({
        safeAreaInsets,
        tokens: { 'ki-outline-hairline-width': 0 },
      });
      const previous = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };

      function assertSizes(layoutProbe: string, insets: NativeSafeAreaInsets) {
        const area = modalContent();
        const nativeArea = first([area.parent].filter((node) => node !== null));
        const surface = first(area.queryAll(({ props }) => props.role === 'dialog'));
        const wrapper = first([surface.parent].filter((node) => node !== null));
        const { width, height } = Dimensions.get('window');
        const usableWidth = width - insets.start - insets.end;
        const usableHeight = height - insets.top - insets.bottom;
        for (const intrinsic of [80, 800]) {
          const [, , , frame] = measureYoga(layoutProbe, width, height, [
            yogaNode(-1, styles(nativeArea)),
            yogaNode(0, styles(area)),
            yogaNode(1, styles(wrapper)),
            yogaNode(2, styles(surface)),
            yogaNode(3, { width: intrinsic, height: intrinsic }),
          ]);
          if (!frame) throw new Error('Yoga did not report the drawer bounds');
          if (placement === 'bottom') {
            // ki-drawer.css placement="bottom" uses max-block-size with auto block-size.
            expect(frame.height).toBe(Math.min(intrinsic, usableHeight / 2));
            expect(frame.y + frame.height).toBe(height - insets.bottom);
          } else {
            // ki-drawer.css [part="dialog"] uses inline-size: min(size, 100%).
            expect(frame.width).toBe(usableWidth / 2);
            expect(frame.x).toBe(
              placement === 'start' ? insets.start : width - insets.end - frame.width,
            );
          }
        }
      }

      try {
        await act(() => {
          Dimensions.set({ window: portrait, screen: portrait });
        });
        const { rerender } = await renderOverlay(drawer, settings(portraitInsets));
        assertSizes(probe, portraitInsets);
        await act(() => {
          Dimensions.set({ window: landscape, screen: landscape });
        });
        await rerender(overlayTheme(drawer, settings(landscapeInsets)));
        assertSizes(probe, landscapeInsets);
      } finally {
        await act(() => {
          Dimensions.set(previous);
        });
      }
    },
  );
}

it.each(['light', 'dark'] as const)('S17 darkens the page behind a %s modal', async (scheme) => {
  await renderOverlay(<KiDialog heading="Archive report" open />, { scheme });
  const channels = (color: unknown) => {
    const match = /rgba?\(([^)]+)\)/u.exec(String(color));
    if (!match?.[1]) throw new Error(`Unsupported colour ${String(color)}`);
    const [r = 0, g = 0, b = 0, a = 1] = match[1].split(',').map(Number);
    return { r, g, b, a };
  };
  const scrim = channels(styles(modalContainer()).backgroundColor);
  // Black at some opacity darkens whatever page lies behind it.
  expect(Math.max(scrim.r, scrim.g, scrim.b)).toBeLessThan(40);
  expect(scrim.a).toBeGreaterThan(0.3);
});

it("S18 keeps a centred dialog's rounded header and fills its confirm action", async () => {
  await renderOverlay(
    <KiDialog open heading="Delete account" confirmLabel="Confirm" fullscreen="never" />,
  );
  const dialog = first(themeGroups('onmars', 'ki-dialog')).select({});
  const button = first(themeGroups('onmars', 'ki-button')).select({});
  const rounded = modalContainer().queryAll(
    (node) => styles(node).borderTopStartRadius !== undefined,
  );
  expect(rounded.length).toBeGreaterThan(0);
  for (const node of rounded) {
    expect(styles(node).borderTopStartRadius).toBeLessThanOrEqual(
      Number(dialog['ki-dialog-radius']),
    );
    expect(styles(node).borderTopStartRadius).toBeGreaterThan(0);
    expect(styles(node).borderTopEndRadius).toBe(styles(node).borderTopStartRadius);
  }
  const confirm = screen.getByRole('button', { name: 'Confirm' });
  expect(styles(confirm).backgroundColor).toBe(button['ki-button-primary-neutral-rest-bg']);
  expect(screen.getByText('Confirm')).toHaveStyle({
    color: button['ki-button-primary-neutral-rest-fg'],
  });
});

it('S19 puts close, title and confirm in one bar on a phone-width screen', async () => {
  const { renderOverlay: renderDialog } = overlayTests('ki-dialog');
  jest.spyOn(Dimensions, 'get').mockReturnValue({
    ...Dimensions.get('window'),
    width: 320,
    fontScale: 1,
  });
  await renderDialog(<KiDialog open heading="New event" fullscreen="always" confirmLabel="Save" />);
  const header = screen.getByRole('header', { name: 'New event' }).parent;
  if (!header) throw new Error('Missing dialog header');
  expect(styles(header).flexDirection).toBe('row');
});

it.each(['onmars', 'material3'] as const)(
  'S15 paints both dialog confirm variants with only the %s dialog theme',
  async (theme) => {
    for (const scheme of ['light', 'dark'] as const) {
      const settings = {
        theme: themeSelector(theme),
        groups: themeGroups(theme, 'ki-dialog'),
        scheme,
      };
      const view = await renderOverlay(
        <KiDialog heading="Edit" open confirmLabel="Save" fullscreen="never" />,
        settings,
      );
      const button = () => screen.getByRole('button', { name: 'Save' });
      const primary = styles(button()).backgroundColor;
      expect(primary).toBe(
        theme === 'onmars'
          ? scheme === 'light'
            ? '#1d1a16'
            : '#edebe7'
          : scheme === 'light'
            ? '#6750a4'
            : '#d0bcff',
      );
      expect(styles(screen.getByText('Save')).color).toBe(
        scheme === 'light' ? '#ffffff' : theme === 'onmars' ? '#1b1916' : '#381e72',
      );
      await view.rerender(
        overlayTheme(
          <KiDialog heading="Edit" open confirmLabel="Save" fullscreen="always" />,
          settings,
        ),
      );
      expect(styles(button()).backgroundColor).toBe(scheme === 'light' ? '#ffffff00' : '#00000000');
      expect(styles(screen.getByText('Save')).color).toBe(
        theme === 'onmars'
          ? scheme === 'light'
            ? '#ad411c'
            : '#dd9781'
          : scheme === 'light'
            ? '#4f378b'
            : '#eaddff',
      );
      await fireEvent(button(), 'responderGrant', {
        persist: jest.fn(),
        currentTarget: { measure: jest.fn() },
        nativeEvent: {},
      });
      expect(styles(button()).backgroundColor).toBe(
        theme === 'onmars'
          ? scheme === 'light'
            ? '#ffebe5'
            : '#452319'
          : scheme === 'light'
            ? '#eaddff'
            : '#4f378b',
      );
      await fireEvent(button(), 'responderTerminate', { persist: jest.fn(), nativeEvent: {} });
      expect(styles(button()).minHeight).toBeGreaterThanOrEqual(44);
      await view.unmount();
    }
  },
);

it('S26 centers the centered dialog heading and direct prose and keeps authored editors start-aligned', async () => {
  await renderOverlay(
    <KiDialog
      open
      heading="Review"
      description="Description"
      fullscreen="never"
      confirmLabel="Save"
    >
      Direct prose
      <TextInput accessibilityLabel="Editor" style={{ textAlign: 'left' }} />
    </KiDialog>,
  );
  for (const text of ['Review', 'Description', 'Direct prose'])
    expect(styles(screen.getByText(text)).textAlign).toBe('center');
  expect(styles(screen.getByLabelText('Editor')).textAlign).toBe('left');
  const title = screen.getByRole('header', { name: 'Review' });
  const close = screen.getByRole('button', { name: 'Close' });
  await fireEvent(close, 'layout', layout(44, 44));
  expect(styles(title).paddingStart).toBeGreaterThanOrEqual(44);
  const header = title.parent;
  if (!header) throw new Error('Expected centered dialog header');
  expect(styles(header).borderBottomWidth).toBeGreaterThan(0);
  const pinned = header.parent;
  const confirm = screen.getByRole('button', { name: 'Save' }).parent;
  if (!pinned || !confirm) throw new Error('Expected dialog header and confirm layers');
  await fireEvent(header, 'layout', layout(240, 160));
  await fireEvent(first(hosts('RCTScrollView')), 'layout', layout(240, 220));
  expect(styles(pinned).transform).toBeUndefined();
  expect(styles(confirm).transform).toBeUndefined();
});
