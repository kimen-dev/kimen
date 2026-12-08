// @native:ki-dialog
// @spec:012-ki-dialog
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Animated, I18nManager, Platform, Text } from 'react-native';

import { KiDialog } from '@kimen/react-native/ki-dialog';
import {
  action,
  first,
  hosts,
  material,
  measurePanel,
  modal,
  modalContainer,
  overlayTests,
  scrim,
  styles,
} from './overlay-support.js';
import { themeGroups } from './theme-support.js';

const { expectProfilePaint, overlayTheme, renderOverlay } = overlayTests('ki-dialog');

const heading = 'Delete account';

it.each(['Confirm', 'Close', 'Escape'] as const)(
  'S19 ignores a queued %s from A after B has opened',
  async (queuedAction) => {
    const savedA = jest.fn();
    const savedB = jest.fn();
    const opened = jest.fn();
    const onKiRequestClose = jest.fn<() => void>();
    const dialog = (open: boolean, decision: string, onKiConfirm: () => void) => (
      <KiDialog
        open={open}
        fullscreen="always"
        heading={decision}
        confirmLabel="Confirm"
        onKiOpen={opened}
        onKiConfirm={onKiConfirm}
        onKiRequestClose={onKiRequestClose}
      />
    );
    const view = await renderOverlay(dialog(true, 'Decision A', savedA));
    await fireEvent(modal(), 'show');
    const dismissA = modal().props.onDismiss as () => void;
    const queued = (
      queuedAction === 'Escape'
        ? modal().props.onRequestClose
        : action(queuedAction).props.onAccessibilityTap
    ) as () => void;
    await view.rerender(overlayTheme(dialog(false, 'Decision A', savedA)));
    await view.rerender(overlayTheme(dialog(true, 'Decision B', savedB)));
    await act(dismissA);
    await fireEvent(modal(), 'show');
    expect(opened.mock.calls).toEqual([[{ openingId: 1 }], [{ openingId: 2 }]]);
    await act(queued);

    expect(savedA).not.toHaveBeenCalled();
    expect(onKiRequestClose).not.toHaveBeenCalled();
    expect(screen.getByText('Decision B')).toBeOnTheScreen();
    await fireEvent.press(action('Confirm'));
    expect(savedB).toHaveBeenCalledTimes(1);
  },
);

it('S6 S14 keeps the panel opaque when native focus enters during motion', async () => {
  const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
  const timing = jest.spyOn(Animated, 'timing').mockReturnValue({
    start,
    stop: jest.fn(),
    reset: jest.fn(),
  });
  const initialFocus = jest.fn();
  await renderOverlay(<KiDialog heading={heading} open initialFocus={initialFocus} />, {
    motion: true,
  });
  const surface = first(hosts('View').filter((node) => node.props.role === 'dialog'));
  expect(styles(surface).opacity ?? 1).toBe(1);
  expect(timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 1 }));
  await fireEvent(modal(), 'show');
  expect(initialFocus).toHaveBeenCalledTimes(1);
});

it('S1 S6 S7 S9 S10 presents an isolated named modal and uses native focus entry', async () => {
  const initialFocus = jest.fn();
  await renderOverlay(
    <KiDialog heading={heading} open initialFocus={initialFocus}>
      Account details
    </KiDialog>,
  );
  expect(modal().props.visible).toBe(true);
  expect(modalContainer().props).toMatchObject({
    accessibilityLabel: heading,
    accessibilityViewIsModal: true,
    importantForAccessibility: 'yes',
  });
  expect(screen.getByRole('header', { name: heading }).props.focusable).toBe(false);
  expect(action('Close')).toBeEnabled();
  await fireEvent(modal(), 'show');
  expect(initialFocus).toHaveBeenCalledTimes(1);
});

it('S20 exposes a visible dialog description as a hint and clears it independently', async () => {
  const description = 'This permanently removes the account.';
  const view = await renderOverlay(<KiDialog heading={heading} open description={description} />);
  const header = () => screen.getByRole('header', { name: heading });
  const surface = () => first(hosts('View').filter((node) => node.props.role === 'dialog'));
  expect(screen.getByText(description)).toBeOnTheScreen();
  expect(header().props.accessibilityHint).toBe(description);
  expect(surface().props.accessibilityHint).toBe(description);

  await view.rerender(overlayTheme(<KiDialog heading={heading} open description="   " />));
  expect(screen.queryByText(description)).toBeNull();
  expect(header().props.accessibilityHint).toBeUndefined();
  expect(surface().props.accessibilityHint).toBeUndefined();
  expect(surface().props.accessibilityLabel).toBe(heading);
});

it('S2 S15 reports a single application close and leaves confirm and footer actions authored', async () => {
  const close = jest.fn();
  const confirm = jest.fn();
  const view = await renderOverlay(
    <KiDialog
      heading={heading}
      open
      onKiClose={close}
      confirmLabel="Delete"
      onKiConfirm={confirm}
      footer={<Text>Legal notice</Text>}
    >
      Are you sure?
    </KiDialog>,
  );
  expect(screen.getByText('Legal notice')).toBeOnTheScreen();
  await fireEvent(modal(), 'show');
  await fireEvent.press(action('Delete'));
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(close).not.toHaveBeenCalled();
  await act(modal().props.onShow as () => void);
  const complete = modal().props.onDismiss as () => void;
  await view.rerender(overlayTheme(<KiDialog heading={heading} open={false} onKiClose={close} />));
  await act(complete);
  expect(screen.queryByText(heading)).toBeNull();
  expect(close).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledWith({ reason: 'method', openingId: 1 });
});

it('S3 S4 only allows scrim dismissal when enabled', async () => {
  const close = jest.fn();
  const view = await renderOverlay(<KiDialog heading={heading} open onKiClose={close} />);
  expect(screen.queryByTestId('kimen-overlay-scrim', { includeHiddenElements: true })).toBeNull();
  await view.rerender(
    overlayTheme(<KiDialog heading={heading} open closeOnBackdrop onKiClose={close} />),
  );
  measurePanel(50, 50, 200, 300);
  await act(modal().props.onShow as () => void);
  const complete = modal().props.onDismiss as () => void;
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  await act(complete);
  expect(close).toHaveBeenCalledWith({ reason: 'backdrop', openingId: 1 });
  expect(screen.queryByText(heading)).toBeNull();
});

it('S8 restores focus after Android Back or hardware Escape uses the native close callback', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const close = jest.fn();
  const restore = jest.fn();
  await renderOverlay(<KiDialog heading={heading} open onKiClose={close} restoreFocus={restore} />);
  await fireEvent(modal(), 'show');
  await fireEvent(modal(), 'requestClose');
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(restore).toHaveBeenCalledTimes(1);
  expect(close).toHaveBeenCalledWith({ reason: 'escape', openingId: 1 });
  expect(screen.queryByText(heading)).toBeNull();
});

it('S8 uses accessibility escape on iOS', async () => {
  const close = jest.fn();
  await renderOverlay(<KiDialog heading={heading} open onKiClose={close} />);
  await act(modal().props.onShow as () => void);
  const complete = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await act(complete);
  expect(close).toHaveBeenCalledWith({ reason: 'escape', openingId: 1 });
});

it('S5 S11 S12 S13 S14 S18 uses token-backed scheme, reading direction and a wrapping footer', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const surface = () => styles(first(hosts('View').filter((node) => node.props.role === 'dialog')));
  const dialog = (
    <KiDialog heading={heading} open confirmLabel="Delete" fullscreen={'bogus' as 'never'} />
  );
  const view = await renderOverlay(dialog, { scheme: 'light' });
  expect(surface()).toMatchObject({ direction: 'rtl' });
  expect(surface().opacity ?? 1).toBe(1);
  const firstPaint = surface().backgroundColor;
  await view.rerender(
    overlayTheme(<KiDialog heading={heading} open confirmLabel="Delete" />, {
      theme: material,
      scheme: 'dark',
      density: 'compact',
    }),
  );
  expect(surface().backgroundColor).not.toBe(firstPaint);
  await expectProfilePaint(view, dialog, 'ki-dialog-bg', () => surface().backgroundColor);
  expect(hosts('View').some((node) => styles(node).flexWrap === 'wrap')).toBe(true);
  expect(screen.getByText(heading).props.numberOfLines).toBeUndefined();
  expect(modal().props.animationType).toBe('none');
});

it('S2 S15 ignores a queued Send funds activation from the dismissed opening', async () => {
  const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
  const timing = jest.spyOn(Animated, 'timing').mockReturnValue({
    start,
    stop: jest.fn(),
    reset: jest.fn(),
  });
  const confirm = jest.fn();
  const close = jest.fn();
  await renderOverlay(
    <KiDialog
      heading="Transfer?"
      confirmLabel="Send funds"
      open
      onKiConfirm={confirm}
      onKiClose={close}
    />,
    { motion: true },
  );
  await fireEvent(modal(), 'show');
  const queued = action('Send funds').props.onAccessibilityTap as () => void;

  const dismiss = action('Close').props.onAccessibilityTap as () => void;
  await act(() => {
    dismiss();
    queued();
  });
  await act(queued);

  expect(modal().props.visible).toBe(true);
  expect(modalContainer().props.accessibilityElementsHidden).toBe(true);
  expect(timing).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ toValue: 0 }),
  );
  expect(confirm).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});

it("S26 keeps a centred dialog's rounded header and fills its confirm action", async () => {
  await renderOverlay(
    <KiDialog open heading={heading} confirmLabel="Confirm" fullscreen="never" />,
  );
  const dialog = first(themeGroups('onmars', 'ki-dialog')).select({});
  const button = first(themeGroups('onmars', 'ki-button')).select({});
  const rounded = modalContainer().queryAll(
    (node) => styles(node).borderTopStartRadius !== undefined,
  );
  expect(rounded.length).toBeGreaterThan(0);
  for (const node of rounded) {
    expect(styles(node).borderTopStartRadius).toBeLessThanOrEqual(dialog['ki-dialog-radius']);
    expect(styles(node).borderTopStartRadius).toBeGreaterThan(0);
    expect(styles(node).borderTopEndRadius).toBe(styles(node).borderTopStartRadius);
  }
  const confirm = screen.getByRole('button', { name: 'Confirm' });
  expect(styles(confirm).backgroundColor).toBe(button['ki-button-primary-neutral-rest-bg']);
  expect(screen.getByText('Confirm')).toHaveStyle({
    color: button['ki-button-primary-neutral-rest-fg'],
  });
});
