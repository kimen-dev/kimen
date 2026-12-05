// @native:ki-dialog
// @spec:126-fullscreen-dialog
import { afterEach, expect, it, jest } from '@jest/globals';
import { KiDialog } from '@kimen/react-native/ki-dialog';
import type { KiDialogCloseDetail } from '@kimen/react-native/ki-dialog';
import { tokens as materialDialog } from '@kimen/react-native/theme/material3/ki-dialog';
import { tokens as baseDialog } from '@kimen/react-native/theme/onmars/ki-dialog';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Text } from 'react-native';

import {
  action,
  first,
  hosts,
  layout,
  material,
  modal,
  mockScreenReaderTarget,
  overlayTests,
  styles,
} from './overlay-support.js';

const { renderOverlay } = overlayTests([baseDialog, materialDialog]);
const dimensions = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };

function resize(width: number, fontScale = dimensions.window.fontScale) {
  Dimensions.set({
    window: { ...dimensions.window, width, fontScale },
    screen: { ...dimensions.screen, width, fontScale },
  });
}

afterEach(() => {
  Dimensions.set(dimensions);
});

const heading = 'New event';
const header = () => screen.getByRole('header', { name: heading });
const panel = () => first(hosts('View').filter((node) => node.props.role === 'dialog'));
const confirmSpace = () => screen.getByTestId('kimen-dialog-confirm-space');
const confirmFrame = (label: string) => {
  const frame = action(label).parent;
  if (!frame) throw new Error('Missing confirmation action layer');
  return frame;
};

it('S1 S4 S10 S11 moves Save across the compact breakpoint and keeps authored content', async () => {
  resize(599);
  const confirm = jest.fn();
  await renderOverlay(
    <KiDialog
      open
      heading={heading}
      fullscreen="compact"
      confirmLabel="Save"
      onKiConfirm={confirm}
      footer={<Text>Authored footer</Text>}
    >
      <Text>Event form</Text>
    </KiDialog>,
  );
  expect(confirmSpace().parent).toBe(header().parent);
  expect(action('Close').parent).toBe(header().parent);
  expect(header().parent?.queryAll((node) => node === screen.getByText('Event form'))).toHaveLength(
    0,
  );
  expect(styles(panel())).toMatchObject({ flex: 1, transform: undefined });
  await fireEvent(modal(), 'show');
  await fireEvent.press(action('Save'));
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(modal().props.visible).toBe(true);
  const save = action('Save');
  const saveParent = confirmFrame('Save');
  await fireEvent(saveParent, 'layout', layout(110, 44));
  expect(styles(confirmSpace())).toMatchObject({ width: 110, height: 44 });
  await fireEvent(confirmSpace(), 'layout', {
    nativeEvent: { layout: { ...layout(110, 44).nativeEvent.layout, y: 29 } },
  });
  expect(styles(saveParent).top).toBe(29);
  const close = action('Close');
  const closeParent = close.parent;
  const authoredFooter = screen.getByText('Authored footer');
  const body = screen.getByText('Event form');
  await fireEvent(save, 'focus');
  const ring = styles(save).outlineWidth;
  expect(ring).toBeGreaterThan(0);

  for (const width of [600, 599]) {
    await act(() => {
      resize(width);
    });
    expect(action('Save')).toBe(save);
    expect(save.parent).toBe(saveParent);
    expect(action('Close')).toBe(close);
    expect(close.parent).toBe(closeParent);
    expect(screen.getByText('Authored footer')).toBe(authoredFooter);
    expect(screen.getByText('Event form')).toBe(body);
    expect(styles(save).outlineWidth).toBe(ring);
    const full = width === 599;
    expect(styles(panel()).flex === 1).toBe(full);
    expect(confirmSpace().parent).toBe(full ? header().parent : authoredFooter.parent);
    if (full) expect(styles(saveParent).top).toBe(29);
    else expect(typeof styles(saveParent).bottom).toBe('number');
    expect(panel().props.accessibilityLabel).toBe(heading);
  }
});

it('S13 S14 orders Close, heading and Save from inline start in RTL', async () => {
  resize(720, 1);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderOverlay(<KiDialog open heading={heading} fullscreen="always" confirmLabel="Save" />);
  const children = header().parent?.children;
  expect(styles(panel()).direction).toBe('rtl');
  expect(children).toEqual([action('Close'), header(), confirmSpace()]);
  expect(styles(confirmFrame('Save')).end).toBe(
    baseDialog.select({})['ki-dialog-heading-padding-inline'],
  );
  for (const label of ['Close', 'Save']) {
    const { minWidth, minHeight } = styles(action(label));
    expect(minWidth).toBeGreaterThanOrEqual(44);
    expect(minHeight).toBeGreaterThanOrEqual(44);
  }
});

it.each(['Close', 'Save'])(
  'S4 S13 S14 retains the focused %s action through width and font scale changes',
  async (label) => {
    resize(720, 1);
    await renderOverlay(
      <KiDialog open heading={heading} fullscreen="always" confirmLabel="Save" />,
    );
    await fireEvent(modal(), 'show');
    const close = action('Close');
    const save = action('Save');
    const headerFrame = header().parent;
    const saveFrame = confirmFrame('Save');
    if (!headerFrame) throw new Error('Missing header');
    await fireEvent(action(label), 'focus');
    const focusRing = styles(action(label)).outlineWidth;
    expect(focusRing).toBeGreaterThan(0);

    for (const [width, scale, direction] of [
      [320, 1, 'column'],
      [720, 1, 'row'],
      [720, 2, 'column'],
      [720, 1, 'row'],
    ] as const) {
      await act(() => {
        resize(width, scale);
      });
      expect(action('Close')).toBe(close);
      expect(action('Save')).toBe(save);
      expect(close.parent).toBe(headerFrame);
      expect(save.parent).toBe(saveFrame);
      expect(confirmSpace().parent).toBe(headerFrame);
      expect(styles(headerFrame).flexDirection).toBe(direction);
      expect(styles(action(label)).outlineWidth).toBe(focusRing);
    }
  },
);

it.each([
  ['always', 800, true],
  ['never', 480, false],
  ['compact', 480, true],
  ['compact', 800, false],
] as const)(
  'S2 S3 S15 uses the %s layout at %d dp with the selected theme',
  async (fullscreen, width, full) => {
    resize(width);
    await renderOverlay(<KiDialog open heading={heading} fullscreen={fullscreen} />, {
      theme: material,
      scheme: 'dark',
    });
    expect(styles(panel()).flex === 1).toBe(full);
    expect(styles(panel()).backgroundColor).toBe(full ? '#1d1b20' : '#2b2930');
    expect(screen.getByText('Close')).toHaveStyle({ color: '#e6e0e9' });
  },
);

it('S4 S13 S14 keeps the heading and localized actions readable at 200 percent', async () => {
  resize(280, 2);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const shared = 'جميع التغييرات التي أجريتها على هذا الموعد في التقويم المشترك';
  const close = `${shared} — تجاهل`;
  const save = `${shared} — احفظ`;
  const dismiss = jest.fn<(detail: KiDialogCloseDetail) => false>(() => false);
  const confirm = jest.fn();
  await renderOverlay(
    <KiDialog
      open
      heading={heading}
      fullscreen="always"
      closeLabel={close}
      confirmLabel={save}
      onKiRequestClose={dismiss}
      onKiConfirm={confirm}
    />,
  );
  await fireEvent(modal(), 'show');

  const headerFrame = header().parent;
  expect(styles(panel()).direction).toBe('rtl');
  expect(headerFrame && styles(headerFrame).flexDirection).toBe('column');
  expect(headerFrame?.children).toEqual([action(close), header(), confirmSpace()]);
  for (const label of [close, save]) {
    const { maxWidth, minHeight, minWidth } = styles(action(label));
    expect(maxWidth).toBeGreaterThan(140);
    expect(maxWidth).toBeLessThan(280);
    expect(minHeight).toBeGreaterThanOrEqual(44);
    expect(minWidth).toBeGreaterThanOrEqual(44);
    expect(screen.getByText(label).props.numberOfLines).toBeUndefined();
  }
  expect(screen.getByText(heading)).toBeOnTheScreen();
  await fireEvent.press(action(close));
  expect(dismiss).toHaveBeenCalledWith({ reason: 'method', openingId: 1 });
  await fireEvent.press(action(save));
  expect(confirm).toHaveBeenCalledTimes(1);
});

it('S4 follows scroll offsets through the animated header with the native Jest preset', async () => {
  await renderOverlay(<KiDialog open heading={heading} fullscreen="always" />);
  const headerFrame = header().parent;
  const pinnedHeader = headerFrame?.parent;
  const scroll = first(hosts('RCTScrollView'));
  if (!headerFrame || !pinnedHeader) throw new Error('Missing scroll layout');
  await fireEvent(headerFrame, 'layout', layout(320, 80));
  await fireEvent(scroll, 'layout', layout(320, 680));
  await fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: 120 } } });
  expect(styles(pinnedHeader).transform).toEqual([{ translateY: 120 }]);
});

it.each([1, 1.9, 2])(
  'S4 S14 pins the measured fullscreen header whenever it fits at font scale %s',
  async (fontScale) => {
    resize(320, fontScale);
    const dismiss = jest.fn<(detail: KiDialogCloseDetail) => false>(() => false);
    const confirm = jest.fn();
    await renderOverlay(
      <KiDialog
        open
        heading={heading}
        fullscreen="always"
        confirmLabel="Save"
        onKiRequestClose={dismiss}
        onKiConfirm={confirm}
      >
        {Array.from({ length: 20 }, (_, line) => (
          <Text key={line}>Event form field {line + 1}</Text>
        ))}
      </KiDialog>,
    );
    const { focus, nativeTag, restore } = mockScreenReaderTarget(heading);
    try {
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledWith(nativeTag);
    } finally {
      restore();
    }
    const scroll = () => first(hosts('RCTScrollView'));
    const focusedHeading = header();
    const close = action('Close');
    const save = action('Save');
    const headerFrame = header().parent;
    const pinnedHeader = headerFrame?.parent;
    const viewport = scroll();
    if (!headerFrame || !pinnedHeader) throw new Error('Missing fullscreen layout');
    await fireEvent(headerFrame, 'layout', layout(320, 176));
    await fireEvent(viewport, 'layout', layout(320, 680));
    await fireEvent.scroll(scroll(), { nativeEvent: { contentOffset: { x: 0, y: 460 } } });
    expect(
      scroll().queryAll((node) => node === screen.getByText('Event form field 20')),
    ).toHaveLength(1);
    expect(styles(pinnedHeader).transform).toBeDefined();
    expect(styles(confirmFrame('Save')).transform).toBeUndefined();

    await fireEvent(viewport, 'layout', layout(320, 300));
    expect(header() === focusedHeading).toBe(true);
    expect(action('Close') === close).toBe(true);
    expect(action('Save') === save).toBe(true);
    expect(styles(pinnedHeader).transform).toBeUndefined();
    expect(styles(confirmFrame('Save')).transform).toEqual([{ translateY: -460 }]);
    expect(focus).toHaveBeenCalledTimes(1);

    await fireEvent.scroll(scroll(), { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
    await fireEvent.press(action('Save'));
    await fireEvent.press(action('Close'));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(dismiss).toHaveBeenCalledWith({ reason: 'method', openingId: 1 });

    await fireEvent(viewport, 'layout', layout(320, 440));
    expect(styles(pinnedHeader).transform).toBeDefined();
    expect(header() === focusedHeading).toBe(true);
  },
);

it.each(['always', 'never'] as const)(
  'S7 omits blank Confirm and names Close in %s layout',
  async (fullscreen) => {
    await renderOverlay(
      <KiDialog
        open
        heading={heading}
        fullscreen={fullscreen}
        closeLabel="   "
        confirmLabel="   "
      />,
    );
    expect(action('Close')).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  },
);

it('S5 S6 S7 S8 gives native focus priority and honors a dismissal veto', async () => {
  const initialFocus = jest.fn();
  const restoreFocus = jest.fn();
  const request = jest
    .fn<(detail: KiDialogCloseDetail) => false | undefined>()
    .mockReturnValue(false);
  await renderOverlay(
    <KiDialog
      open
      heading={heading}
      fullscreen="always"
      closeLabel="Discard"
      initialFocus={initialFocus}
      restoreFocus={restoreFocus}
      onKiRequestClose={request}
    />,
  );
  await fireEvent(modal(), 'show');
  expect(initialFocus).toHaveBeenCalledTimes(1);
  const dismiss = modal().props.onDismiss as () => void;
  await fireEvent(modal(), 'requestClose');
  expect(request).toHaveBeenNthCalledWith(1, { reason: 'escape', openingId: 1 });
  expect(modal().props.visible).toBe(true);
  await fireEvent.press(action('Discard'));
  expect(request).toHaveBeenNthCalledWith(2, { reason: 'method', openingId: 1 });
  expect(modal().props.visible).toBe(true);
  request.mockReturnValue(undefined);
  await fireEvent.press(action('Discard'));
  await act(dismiss);
  expect(restoreFocus).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('header', { name: heading })).toBeNull();
});
