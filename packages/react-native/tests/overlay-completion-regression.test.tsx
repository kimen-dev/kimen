// @native:ki-dialog
// @spec:012-ki-dialog
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Animated, Platform } from 'react-native';

import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiDialog } from '@kimen/react-native/ki-dialog';
import type { KiDialogCloseDetail } from '@kimen/react-native/ki-dialog';
import {
  action,
  mockJavaScriptAnimations,
  modal,
  modalContainer,
  overlayTests,
} from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests('ki-alert', 'ki-dialog');

it('S19 does not announce a native dialog until it receives onShow', async () => {
  const announced = jest.fn();
  const confirm = jest.fn();
  await renderOverlay(
    <KiDialog
      heading="Archive"
      open
      confirmLabel="Apply"
      onKiOpen={announced}
      onKiConfirm={confirm}
    />,
  );
  expect(announced).not.toHaveBeenCalled();
  await fireEvent.press(action('Apply'));
  expect(confirm).not.toHaveBeenCalled();

  const show = modal().props.onShow as () => void;
  await act(show);
  await act(show);
  expect(announced.mock.calls).toEqual([[{ openingId: 1 }]]);
  await fireEvent.press(action('Apply'));
  expect(confirm).toHaveBeenCalledTimes(1);
});

it('S6 S19 resolves entry focus before notifying the host and leaves the host’s focus alone', async () => {
  const focus: string[] = [];
  const sample = (heading: string) => (
    <KiDialog
      heading={heading}
      open
      initialFocus={() => focus.push('heading')}
      onKiOpen={() => focus.push('editor')}
    />
  );
  const view = await renderOverlay(sample('Archive'));
  const show = modal().props.onShow as () => void;
  await act(show);
  expect(focus).toEqual(['heading', 'editor']);
  await view.rerender(overlayTheme(sample('Archive now')));
  await act(show);
  expect(focus).toEqual(['heading', 'editor']);
});

it.each([
  ['confirm then close', ['open', 'announced', 'request', 'close']],
  ['close then confirm', ['open', 'announced', 'request', 'close']],
  ['host close then confirm', ['open', 'announced', 'close']],
  ['confirm then host close', ['open', 'announced', 'close']],
] as const)('S19 S25 settles the opening callback before running %s', async (order, expected) => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'android');
  const events: string[] = [];
  const initialFocus = jest.fn();

  function Host() {
    const [open, setOpen] = useState(true);
    return (
      <KiDialog
        heading="Archive"
        open={open}
        fullscreen="always"
        confirmLabel="Apply"
        initialFocus={initialFocus}
        onKiOpen={() => {
          events.push('open');
          if (order.startsWith('confirm')) confirm();
          if (order.includes('host')) setOpen(false);
          else close();
          if (order.endsWith('confirm')) confirm();
          events.push('announced');
        }}
        onKiConfirm={() => events.push('confirm')}
        onKiRequestClose={() => {
          events.push('request');
        }}
        onKiClose={() => events.push('close')}
      />
    );
  }

  await renderOverlay(<Host />);
  const confirm = action('Apply').props.onAccessibilityTap as () => void;
  const close = action('Close').props.onAccessibilityTap as () => void;
  await fireEvent(modal(), 'show');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(events).toEqual(expected);
  expect(initialFocus).toHaveBeenCalledTimes(1);
});

it.each([
  ['ios', false, false],
  ['ios', true, true],
  ['ios', true, false],
  ['android', false, false],
  ['android', true, true],
  ['android', true, false],
] as const)(
  'S8 S25 pairs a late %s opening with one close (motion: %s, shown during exit: %s)',
  async (platform, motion, showDuringExit) => {
    const timing = mockJavaScriptAnimations();
    jest.replaceProperty(Platform, 'OS', platform);
    const restore = jest.fn();
    const opened = jest.fn();
    const closed = jest.fn();
    const initialFocus = jest.fn();
    const sample = (open: boolean) => (
      <KiDialog
        heading="Archive"
        open={open}
        onKiOpen={opened}
        onKiClose={closed}
        initialFocus={initialFocus}
        restoreFocus={restore}
      />
    );
    const settings = { motion };
    const view = await renderOverlay(sample(true), settings);
    const show = modal().props.onShow as () => void;
    const dismiss = modal().props.onDismiss as () => void;
    await view.rerender(overlayTheme(sample(false), settings));
    if (motion) expect(modalContainer().props.accessibilityElementsHidden).toBe(true);
    const exitDuration = timing.mock.lastCall?.[1].duration ?? 0;
    if (showDuringExit) await act(show);
    await act(() => jest.advanceTimersByTimeAsync(exitDuration + 17));
    expect(
      screen.container.queryAll(({ type, props }) => type === 'Modal' && props.visible === true),
    ).toHaveLength(0);
    if (!showDuringExit) {
      expect(opened).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
      await act(show);
    }
    await act(show);
    if (platform === 'ios') {
      await act(dismiss);
      await act(dismiss);
    } else {
      await act(() => jest.advanceTimersByTimeAsync(17));
    }
    expect(restore).toHaveBeenCalledTimes(1);
    expect(initialFocus).not.toHaveBeenCalled();
    expect(opened.mock.calls).toEqual([[{ openingId: 1 }]]);
    expect(closed.mock.calls).toEqual([[{ reason: 'method', openingId: 1 }]]);
  },
);

it('S19 cannot announce a dismissed attempt when its old onShow arrives', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const lifecycle = jest.fn();
  const restoreFocus = jest.fn();
  const sample = (open: boolean) => (
    <KiDialog
      heading="Archive"
      open={open}
      onKiOpen={lifecycle}
      onKiClose={lifecycle}
      restoreFocus={restoreFocus}
    />
  );
  const view = await renderOverlay(sample(true));
  const showA = modal().props.onShow as () => void;
  const dismissA = modal().props.onDismiss as () => void;
  await view.rerender(overlayTheme(sample(false)));
  await act(dismissA);
  await act(showA);
  expect(lifecycle).not.toHaveBeenCalled();
  expect(restoreFocus).not.toHaveBeenCalled();

  await view.rerender(overlayTheme(sample(true)));
  await fireEvent(modal(), 'show');
  expect(lifecycle.mock.calls).toEqual([[{ openingId: 1 }]]);
});

it.each(['none', 'show', 'dismiss', 'both'] as const)(
  'S15 S19 completes an unshown opening without taking the next iOS dismissal (late callbacks: %s)',
  async (lateCallbacks) => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'ios');
    const opened: number[] = [];
    const closed: KiDialogCloseDetail[] = [];
    const restore = jest.fn();
    const initialFocus = jest.fn();
    const onKiOpen = ({ openingId }: { openingId: number }) => opened.push(openingId);
    const sample = (open: boolean) => (
      <KiDialog
        heading="Archive report"
        open={open}
        restoreFocus={restore}
        initialFocus={initialFocus}
        onKiOpen={onKiOpen}
        onKiClose={(detail) => closed.push(detail)}
      />
    );
    const view = await renderOverlay(sample(true));
    const showA = modal().props.onShow as () => void;
    const dismissA = modal().props.onDismiss as () => void;
    // A is hidden before JS hears whether iOS presented it.
    await view.rerender(overlayTheme(sample(false)));
    await view.rerender(overlayTheme(sample(true)));
    if (lateCallbacks === 'show') await act(showA);
    expect(initialFocus).not.toHaveBeenCalled();
    await act(modal().props.onShow as () => void);
    expect(initialFocus).toHaveBeenCalledTimes(1);
    await act(() => jest.advanceTimersByTimeAsync(17));
    expect(opened).toEqual([1]);
    expect(closed).toEqual([]);
    expect(restore).not.toHaveBeenCalled();

    const nativeFinish = modal().props.onDismiss as () => void;
    await fireEvent(modalContainer(), 'accessibilityEscape');
    if (lateCallbacks === 'both') await act(showA);
    if (lateCallbacks === 'dismiss' || lateCallbacks === 'both') await act(dismissA);
    expect(closed).toEqual([]);
    expect(restore).not.toHaveBeenCalled();
    await act(nativeFinish);
    expect(closed).toEqual([{ reason: 'escape', openingId: 1 }]);
    expect(restore).toHaveBeenCalledTimes(1);
  },
);

it.each(['A', 'B'] as const)(
  'S8 S19 completes both confirmed iOS presentations when %s dismisses first',
  async (first) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const opened = jest.fn();
    const closeA = jest.fn();
    const closeB = jest.fn();
    const restoreA = jest.fn();
    const restoreB = jest.fn();
    const sample = (open: boolean, decision: 'A' | 'B') => (
      <KiDialog
        open={open}
        heading={decision}
        onKiOpen={opened}
        onKiClose={decision === 'A' ? closeA : closeB}
        restoreFocus={decision === 'A' ? restoreA : restoreB}
      />
    );

    const view = await renderOverlay(sample(true, 'A'));
    const showA = modal().props.onShow as () => void;
    const dismissA = modal().props.onDismiss as () => void;
    await view.rerender(overlayTheme(sample(false, 'A')));
    expect(opened).not.toHaveBeenCalled();
    await act(showA);
    expect(opened.mock.calls).toEqual([[{ openingId: 1 }]]);

    await view.rerender(overlayTheme(sample(true, 'B')));
    await fireEvent(modal(), 'show');
    const dismissB = modal().props.onDismiss as () => void;
    await view.rerender(overlayTheme(sample(false, 'B')));
    expect(opened.mock.calls).toEqual([[{ openingId: 1 }], [{ openingId: 2 }]]);

    if (first === 'A') {
      await act(dismissA);
      expect(closeA).toHaveBeenCalledWith({ reason: 'method', openingId: 1 });
      expect(closeB).not.toHaveBeenCalled();
      await act(dismissB);
    } else {
      await act(dismissB);
      expect(closeA).not.toHaveBeenCalled();
      expect(closeB).toHaveBeenCalledWith({ reason: 'method', openingId: 2 });
      await act(dismissA);
    }

    await act(dismissA);
    await act(dismissB);
    expect(closeA.mock.calls).toEqual([[{ reason: 'method', openingId: 1 }]]);
    expect(closeB.mock.calls).toEqual([[{ reason: 'method', openingId: 2 }]]);
    expect(restoreA).not.toHaveBeenCalled();
    expect(restoreB).toHaveBeenCalledTimes(1);
  },
);

it('S19 does not announce a closing dialog again when the host changes its callback', async () => {
  const first = jest.fn();
  const next = jest.fn();
  const view = await renderOverlay(<KiDialog heading="Archive report" open onKiOpen={first} />);
  await fireEvent(modal(), 'show');
  expect(first).toHaveBeenCalledWith({ openingId: 1 });
  const dismiss = modal().props.onDismiss as () => void;

  await view.rerender(
    overlayTheme(<KiDialog heading="Archive report" open={false} onKiOpen={next} />),
  );
  expect(next).not.toHaveBeenCalled();

  await view.rerender(overlayTheme(<KiDialog heading="Archive report" open onKiOpen={next} />));
  await act(dismiss);
  await fireEvent(modal(), 'show');
  expect(next).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledWith({ openingId: 2 });
});

it('S19 S25 does not reopen after Back until the host changes the open value', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'android');
  const opened = jest.fn();
  const closed = jest.fn();
  const sample = (open: boolean, onKiConfirm?: () => void) => (
    <KiDialog
      heading="Archive report"
      open={open}
      onKiOpen={opened}
      onKiClose={closed}
      {...(onKiConfirm && { onKiConfirm })}
    />
  );
  const view = await renderOverlay(sample(true));
  await act(modal().props.onShow as () => void);
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(closed).toHaveBeenCalledWith({ reason: 'escape', openingId: 1 });

  await view.rerender(overlayTheme(sample(true, jest.fn())));
  expect(screen.queryByText('Archive report')).toBeNull();
  expect(opened).toHaveBeenCalledTimes(1);

  await view.rerender(overlayTheme(sample(false)));
  await view.rerender(overlayTheme(sample(true)));
  await act(modal().props.onShow as () => void);
  expect(opened.mock.calls).toEqual([[{ openingId: 1 }], [{ openingId: 2 }]]);
});

it.each(['ios', 'android'] as const)(
  'S19 S25 reports A and saves B once after the %s exit',
  async (platform) => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', platform);
    const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
    jest.spyOn(Animated, 'timing').mockReturnValue({
      start,
      stop: jest.fn(),
      reset: jest.fn(),
    });
    const opened: number[] = [];
    const closed: KiDialogCloseDetail[] = [];
    const saves: string[] = [];
    const restore = jest.fn();
    const focus = jest.fn();
    let current: string | undefined;
    const sample = (open: boolean, decision: string) => (
      <KiDialog
        heading={`Decision ${decision}`}
        open={open}
        confirmLabel="Confirm"
        restoreFocus={restore}
        initialFocus={() => focus(decision)}
        onKiOpen={({ openingId }) => {
          opened.push(openingId);
          current = decision;
        }}
        onKiClose={(detail) => {
          closed.push(detail);
          if (detail.openingId === opened.at(-1)) current = undefined;
        }}
        onKiConfirm={() => {
          if (current) saves.push(current);
        }}
      />
    );
    const motion = { motion: true };
    const view = await renderOverlay(sample(true, 'A'), motion);
    await act(modal().props.onShow as () => void);
    const dismissA = modal().props.onDismiss as () => void;
    await fireEvent(modalContainer(), 'accessibilityEscape');
    expect(modal().props.visible).toBe(true);
    expect(modalContainer().props.accessibilityElementsHidden).toBe(true);
    expect(closed).toEqual([]);
    const finishA = start.mock.lastCall?.[0];
    await view.rerender(overlayTheme(sample(false, 'A'), motion));
    await view.rerender(overlayTheme(sample(true, 'B'), motion));
    expect(screen.getByText('Decision A', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('Decision B', { includeHiddenElements: true })).toBeNull();
    expect(modal().props.visible).toBe(true);
    expect(opened).toEqual([1]);
    await act(() => {
      finishA?.({ finished: true });
    });
    expect(screen.queryByText('Decision A', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText('Decision B', { includeHiddenElements: true })).toBeNull();
    if (platform === 'ios') await act(dismissA);
    else await act(() => jest.advanceTimersByTimeAsync(17));
    expect(closed).toEqual([{ reason: 'escape', openingId: 1 }]);
    await act(modal().props.onShow as () => void);
    expect(opened).toHaveLength(2);
    expect(opened[0]).not.toBe(opened[1]);
    expect(closed).toEqual([{ reason: 'escape', openingId: opened[0] }]);
    expect(restore).not.toHaveBeenCalled();
    expect(focus.mock.calls).toEqual([['A'], ['B']]);
    expect(screen.getByText('Decision B')).toBeOnTheScreen();
    await fireEvent.press(action('Confirm'));
    expect(saves).toEqual(['B']);
    const finishB = modal().props.onDismiss as () => void;
    await view.rerender(overlayTheme(sample(false, 'B'), motion));
    expect(modal().props.visible).toBe(true);
    await act(() => {
      start.mock.lastCall?.[0]?.({ finished: true });
    });
    if (platform === 'ios') await act(finishB);
    else await act(() => jest.advanceTimersByTimeAsync(17));
    expect(closed).toEqual([
      { reason: 'escape', openingId: opened[0] },
      { reason: 'method', openingId: opened[1] },
    ]);
    expect(restore).toHaveBeenCalledTimes(1);
  },
);

it.each([false, true])(
  'S8 keeps each rapid iOS dialog completion when the next is already closing: %s',
  async (delayFirst) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const calls: string[] = [];
    const sample = (open: boolean) => (
      <KiDialog
        heading="Archive"
        open={open}
        restoreFocus={() => calls.push('restore')}
        onKiClose={({ reason }) => calls.push(reason)}
      />
    );
    const view = await renderOverlay(sample(true));
    await act(modal().props.onShow as () => void);
    const firstDismiss = modal().props.onDismiss as () => void;
    await fireEvent(modalContainer(), 'accessibilityEscape');
    await view.rerender(overlayTheme(sample(false)));
    await view.rerender(overlayTheme(sample(true)));
    expect(screen.queryByText('Archive')).toBeNull();
    await act(firstDismiss);
    expect(calls).toEqual(['escape']);
    await act(modal().props.onShow as () => void);
    expect(screen.getByText('Archive')).toBeOnTheScreen();
    const secondDismiss = modal().props.onDismiss as () => void;
    await fireEvent.press(action('Close'));
    if (delayFirst) {
      await act(() => {
        firstDismiss();
      });
      expect(calls).toEqual(['escape']);
    }
    await act(() => {
      secondDismiss();
    });
    expect(calls).toEqual(['escape', 'restore', 'method']);
  },
);

it('S8 restores focus with the callback accepted before the exit animation', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
  jest.spyOn(Animated, 'timing').mockReturnValue({ start, stop: jest.fn(), reset: jest.fn() });
  const restoreA = jest.fn();
  const restoreB = jest.fn();
  const sample = (open: boolean, restoreFocus: () => void) => (
    <KiDialog heading="Archive" open={open} restoreFocus={restoreFocus} />
  );
  const motion = { motion: true };
  const view = await renderOverlay(sample(true, restoreA), motion);
  await act(modal().props.onShow as () => void);
  const dismissA = modal().props.onDismiss as () => void;
  await fireEvent.press(action('Close'));
  await view.rerender(overlayTheme(sample(false, restoreB), motion));
  expect(restoreA).not.toHaveBeenCalled();
  expect(restoreB).not.toHaveBeenCalled();
  await act(() => start.mock.lastCall?.[0]?.({ finished: true }));
  await act(dismissA);
  expect(restoreA).toHaveBeenCalledTimes(1);
  expect(restoreB).not.toHaveBeenCalled();
});

it('S8 S15 uses the outgoing callbacks when a prop close replaces them in the same commit', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const restoreA = jest.fn();
  const restoreB = jest.fn();
  const closeA = jest.fn();
  const closeB = jest.fn();
  const view = await renderOverlay(
    <KiDialog heading="Archive" open restoreFocus={restoreA} onKiClose={closeA} />,
  );
  await fireEvent(modal(), 'show');
  const dismiss = modal().props.onDismiss as () => void;
  await view.rerender(
    overlayTheme(
      <KiDialog heading="Archive" open={false} restoreFocus={restoreB} onKiClose={closeB} />,
    ),
  );
  await act(dismiss);
  expect(restoreA).toHaveBeenCalledTimes(1);
  expect(closeA.mock.calls).toEqual([[{ reason: 'method', openingId: 1 }]]);
  expect(restoreB).not.toHaveBeenCalled();
  expect(closeB).not.toHaveBeenCalled();
});

it('S8 captures the latest committed focus callback when a retained control requests close', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const former = jest.fn();
  const latest = jest.fn();
  const sample = (restoreFocus: () => void) => (
    <KiDialog heading="Archive" open restoreFocus={restoreFocus} />
  );
  const view = await renderOverlay(sample(former));
  await fireEvent(modal(), 'show');
  const close = action('Close').props.onAccessibilityTap as () => void;
  const dismiss = modal().props.onDismiss as () => void;
  await view.rerender(overlayTheme(sample(latest)));
  await act(close);
  await act(dismiss);
  expect(former).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledTimes(1);
});

it('finding 5 completes dialog close after the modal hides and host focus has been restored', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const calls: string[] = [];
  await renderOverlay(
    <KiDialog
      heading="Archive"
      open
      restoreFocus={() => {
        calls.push('restore');
      }}
      onKiClose={({ reason }) => {
        calls.push(reason, screen.queryByText('Archive') ? 'visible' : 'hidden');
      }}
    />,
  );
  await act(modal().props.onShow as () => void);
  const nativeFinish = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(calls).toEqual([]);
  await act(() => {
    nativeFinish();
    nativeFinish();
  });
  expect(calls).toEqual(['restore', 'escape', 'hidden']);
});

it('finding 5 a fullscreen dialog veto leaves the surface present for both supported request paths', async () => {
  const request = jest.fn<() => false>().mockReturnValue(false);
  const completed = jest.fn();
  await renderOverlay(
    <KiDialog
      heading="Archive"
      fullscreen="always"
      open
      onKiRequestClose={request}
      onKiClose={completed}
    />,
  );
  await fireEvent(modal(), 'show');
  await fireEvent.press(action('Close'));
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(request.mock.calls).toEqual([
    [{ reason: 'method', openingId: 1 }],
    [{ reason: 'escape', openingId: 1 }],
  ]);
  expect(completed).not.toHaveBeenCalled();
  expect(screen.getByText('Archive')).toBeOnTheScreen();
});

it('finding 5 completes alert dismissal after removing the content', async () => {
  const states: boolean[] = [];
  await renderOverlay(
    <KiAlert
      dismissible
      onKiDismiss={() => {
        states.push(screen.queryByText('Saved') !== null);
      }}
    >
      Saved
    </KiAlert>,
  );
  await fireEvent.press(action('Dismiss'));
  expect(states).toEqual([false]);
});

it('S5 S25 discards a retained dialog action after its surface unmounts', async () => {
  const confirm = jest.fn();
  const view = await renderOverlay(
    <KiDialog open heading="Review changes" confirmLabel="Apply" onKiConfirm={confirm} />,
  );
  await fireEvent(modal(), 'show');
  const press = action('Apply').props.onAccessibilityTap as () => void;

  await view.unmount();
  await act(press);
  expect(confirm).not.toHaveBeenCalled();
});
