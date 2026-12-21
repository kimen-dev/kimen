// @native:ki-confirmation
// @spec:098-ki-confirmation
import { AuthoredField, renderPassiveForm } from './authored-form-support.js';
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { Dimensions, Text } from 'react-native';

import { KiConfirmation } from '@kimen/react-native/ki-confirmation';
import { state } from './support.js';
import { compositeTests } from './composite-support.js';
import {
  action,
  first,
  hosts,
  layout,
  material,
  modal,
  mockScreenReaderTarget,
  modalContainer,
  queuedSpeech,
  styles,
} from './overlay-support.js';
import { themeGroups } from './theme-support.js';

const dialogBase = first(themeGroups('onmars', 'ki-dialog'));

const { overlayTheme, renderOverlay } = compositeTests(
  'ki-confirmation',
  'ki-note',
  'ki-checkbox',
  'ki-dialog',
);

const request = {
  heading: 'Delete this report?',
  action: 'delete_report',
  approveLabel: 'Delete report',
  denyLabel: 'Keep report',
};

it('S1 S2 S4 S7 S17 S22 S23 shows context and reports an explicit preference exactly once', async () => {
  const approve = jest.fn();
  const deny = jest.fn();
  await renderOverlay(
    <KiConfirmation
      {...request}
      remember
      tone="danger"
      consequence="This deletion is permanent."
      onKiApprove={approve}
      onKiDeny={deny}
    >
      <Text>Weekly report</Text>
    </KiConfirmation>,
  );
  expect(screen.getByText('delete_report')).toHaveStyle({
    fontFamily: 'JetBrains Mono',
    fontSize: 12,
    backgroundColor: '#f3f0eb',
  });
  expect(screen.getByText('Weekly report')).toBeOnTheScreen();
  expect(screen.getByText('This deletion is permanent.')).toHaveStyle({ color: '#181613' });
  const note = first(hosts('View').filter((node) => styles(node).backgroundColor === '#fcf0dc'));
  expect(within(note).getByText('This deletion is permanent.')).toBeOnTheScreen();
  expect(note.queryAll((node) => node.type === 'RNSVGPath')).toHaveLength(1);
  expect(
    screen
      .getAllByRole('button')
      .map((row) =>
        within(row).queryByText('Keep report')
          ? 'Keep report'
          : within(row).queryByText('Delete report')
            ? 'Delete report'
            : '',
      )
      .indexOf('Keep report'),
  ).toBeLessThan(
    screen
      .getAllByRole('button')
      .map((row) =>
        within(row).queryByText('Keep report')
          ? 'Keep report'
          : within(row).queryByText('Delete report')
            ? 'Delete report'
            : '',
      )
      .indexOf('Delete report'),
  );
  expect(styles(action('Delete report')).minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(modal(), 'show');
  await fireEvent(screen.getByRole('checkbox'), 'accessibilityTap');
  expect(state(screen.getByRole('checkbox')).checked).toBe(true);
  expect(approve).not.toHaveBeenCalled();
  await fireEvent(action('Delete report'), 'accessibilityTap');
  expect(approve).toHaveBeenCalledTimes(1);
  expect(approve).toHaveBeenCalledWith({ remember: true });
  expect(action('Keep report')).toBeDisabled();
  await fireEvent.press(action('Keep report'));
  expect(deny).not.toHaveBeenCalled();
});

it('S3 S5 S6 handles refusal, summarizes the result and resets a replacement request', async () => {
  const deny = jest.fn();
  const view = await renderOverlay(<KiConfirmation {...request} remember onKiDeny={deny} />);
  await fireEvent(modal(), 'show');
  await fireEvent.press(screen.getByRole('checkbox'));
  await fireEvent.press(action('Keep report'));
  expect(deny).toHaveBeenCalledTimes(1);
  expect(deny).toHaveBeenCalledWith();
  await view.rerender(
    overlayTheme(
      <KiConfirmation {...request} state="denied" resolvedBy="Mara" resolvedAt="10:32" />,
    ),
  );
  expect(screen.getByText('Denied')).toBeOnTheScreen();
  expect(screen.getByText('Mara')).toBeOnTheScreen();
  expect(screen.getByText('10:32')).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox')).toBeNull();
  await view.rerender(overlayTheme(<KiConfirmation {...request} action="delete_draft" remember />));
  expect(state(screen.getByRole('checkbox')).checked).toBe(false);
  expect(action('Delete report')).toBeEnabled();
});

it('S8 S9 S10 S13 S14 S15 S16 keeps a pending request named and visible when dismissal is attempted', async () => {
  const approve = jest.fn();
  const queued = queuedSpeech();
  await renderOverlay(<KiConfirmation {...request} onKiApprove={approve} />, {
    theme: material,
    scheme: 'dark',
    increasedContrast: true,
    direction: 'rtl',
  });
  expect(modalContainer().props.accessibilityLabel).toBe(request.heading);
  expect(queued).toHaveBeenCalledWith(request.heading, { queue: true });
  await fireEvent(modal(), 'show');
  await fireEvent(modal(), 'requestClose');
  expect(approve).not.toHaveBeenCalled();
  expect(action('Delete report')).toBeEnabled();
  expect(screen.getByText('delete_report')).toBeOnTheScreen();
});

const dimensions = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };

afterEach(() => {
  Dimensions.set(dimensions);
});

it('S8 retains the focused Close action across the confirmation header breakpoints', async () => {
  const breakpoint = dialogBase.select({})['ki-dialog-max-width'];
  if (breakpoint === undefined) throw new Error('Missing header stacking breakpoint');
  const resize = (width: number, fontScale: number) => {
    Dimensions.set({
      window: { ...dimensions.window, width, fontScale },
      screen: { ...dimensions.screen, width, fontScale },
    });
  };
  resize(breakpoint, 1);
  await renderOverlay(<KiConfirmation {...request} />);
  await fireEvent(modal(), 'show');
  const close = action('Close');
  const closeParent = close.parent;
  const approve = action(request.approveLabel);
  const approveParent = approve.parent;
  await fireEvent(close, 'focus');
  const ring = styles(close).outlineWidth;
  expect(ring).toBeGreaterThan(0);

  for (const [width, scale] of [
    [breakpoint - 1, 1],
    [breakpoint, 1],
    [breakpoint, 2],
    [breakpoint, 1],
  ] as const) {
    await act(() => {
      resize(width, scale);
    });
    if (!closeParent) throw new Error('Missing confirmation header');
    expect(styles(closeParent).flexDirection).toBe(
      width < breakpoint || scale >= 2 ? 'column-reverse' : 'row',
    );
    expect(action('Close')).toBe(close);
    expect(close.parent).toBe(closeParent);
    expect(action(request.approveLabel)).toBe(approve);
    expect(approve.parent).toBe(approveParent);
    expect(styles(close).outlineWidth).toBe(ring);
  }
});

it.each([1, 1.9, 2])(
  'S8 keeps Close reachable alongside a long preview at font scale %s',
  async (fontScale) => {
    await act(() => {
      Dimensions.set({
        window: { ...dimensions.window, width: 320, fontScale },
        screen: { ...dimensions.screen, width: 320, fontScale },
      });
    });
    await renderOverlay(
      <KiConfirmation {...request}>
        {Array.from({ length: 20 }, (_, line) => (
          <Text key={line}>Preview line {line + 1}</Text>
        ))}
      </KiConfirmation>,
    );
    const { focus, nativeTag, restore } = mockScreenReaderTarget(request.heading);
    try {
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledWith(nativeTag);
    } finally {
      restore();
    }
    const focusedHeading = screen.getByRole('header', { name: request.heading });
    const close = action('Close');
    const head = close.parent;
    const pinnedHeader = head?.parent;
    const scroll = () => first(hosts('RCTScrollView'));
    const viewport = scroll();
    if (!head || !pinnedHeader) throw new Error('Missing confirmation layout');
    await fireEvent(head, 'layout', layout(320, 150));
    await fireEvent(viewport, 'layout', layout(320, 680));
    await fireEvent.scroll(scroll(), { nativeEvent: { contentOffset: { x: 0, y: 460 } } });
    expect(styles(pinnedHeader).transform).toBeDefined();
    expect(scroll().queryAll((node) => node === screen.getByText('Preview line 20'))).toHaveLength(
      1,
    );

    await fireEvent(viewport, 'layout', layout(320, 300));
    expect(screen.getByRole('header', { name: request.heading }) === focusedHeading).toBe(true);
    expect(action('Close') === close).toBe(true);
    expect(styles(pinnedHeader).transform).toBeUndefined();
    expect(focus).toHaveBeenCalledTimes(1);
    await fireEvent.scroll(scroll(), { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
    await fireEvent.press(action('Close'));
    expect(screen.queryByRole('header', { name: request.heading })).toBeNull();
  },
);

it('S18 S19 withholds incomplete decisions and warns when development labels are missing', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    const view = await renderOverlay(<KiConfirmation {...request} action="" />);
    expect(screen.queryByRole('button', { name: request.approveLabel })).toBeNull();
    await view.rerender(overlayTheme(<KiConfirmation {...request} approveLabel="" />));
    expect(screen.queryByRole('button', { name: request.denyLabel })).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('approve-label and deny-label'));
  } finally {
    warn.mockRestore();
  }
});

it('S12 approves the request without submitting or contributing data to its form', async () => {
  const approve = jest.fn();
  const { form, onKiSubmit } = await renderPassiveForm(
    <>
      <AuthoredField name="preference" value="email" />
      {overlayTheme(<KiConfirmation {...request} remember onKiApprove={approve} />)}
    </>,
  );
  await fireEvent(modal(), 'show');
  await fireEvent.press(screen.getByRole('checkbox'));
  await fireEvent.press(action('Delete report'));
  expect(approve.mock.calls).toEqual([[{ remember: true }]]);
  expect(onKiSubmit).not.toHaveBeenCalled();
  expect(await form.getFormData()).toEqual([['preference', 'email']]);
});
