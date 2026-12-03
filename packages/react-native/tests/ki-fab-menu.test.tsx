// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import fc from 'fast-check';
import { Animated, Dimensions, Platform } from 'react-native';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { tokens as fabMenuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as fabMenuMd } from '@kimen/react-native/theme/material3/ki-fab-menu';
import { tokens as fabMenuItemBase } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as fabMenuItemMd } from '@kimen/react-native/theme/material3/ki-fab-menu-item';
import { compositeTests } from './composite-support.js';
import {
  action,
  expandedFab,
  first,
  hosts,
  layout,
  layoutFabCloser,
  layoutFabFirstAction,
  material,
  measureFabFrames,
  measureFrames,
  measurePanel,
  mockScreenReaderTarget,
  modal,
  modalContainer,
  presentAndLayoutFabCloser,
  scrim,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

const items = Array.from({ length: 7 }, (_, index) => (
  <KiFabMenuItem key={index} value={String(index)}>
    Action {index}
  </KiFabMenuItem>
));

it('S30 an initially open native menu enters through its in-modal close control', async () => {
  measureFabFrames(
    (callback) => {
      callback(100, 380, 56, 56);
    },
    (callback) => {
      callback(0, 0, 320, 480);
    },
  );
  const { focus, nativeTag, restore } = mockScreenReaderTarget('Close actions');
  try {
    await renderOverlay(
      <KiFabMenu open label="Actions" closeLabel="Close actions">
        {items}
      </KiFabMenu>,
    );
    expect(focus).not.toHaveBeenCalled();
    await layoutFabCloser();
    expect(screen.getByRole('menuitem', { name: 'Action 0' })).toBeVisible();
    expect(focus).toHaveBeenCalledWith(nativeTag);
  } finally {
    restore();
  }
});

it.each(['programmatic', 'touch'] as const)(
  'S31 S33 requests modal entry on show after a %s open reports its state',
  async (opening) => {
    measureFabFrames(
      (callback) => {
        callback(100, 380, 56, 56);
      },
      (callback) => {
        callback(0, 0, 320, 480);
      },
    );
    const { focus, nativeTag, restore } = mockScreenReaderTarget('Close actions');
    const onOpen = jest.fn();
    const menu = (open: boolean) => (
      <KiFabMenu open={open} label="Actions" closeLabel="Close actions" onKiOpen={onOpen}>
        {items}
      </KiFabMenu>
    );
    try {
      const view = await renderOverlay(menu(false));
      if (opening === 'touch') await fireEvent.press(action('Actions'));
      else await view.rerender(overlayTheme(menu(true)));
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(focus).not.toHaveBeenCalled();
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledWith(nativeTag);
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledTimes(1);
    } finally {
      restore();
    }
  },
);

it('S1 S2 S4 S5 S6 S7 S11 S16 exposes a bounded, ordered action list and delivers selection once', async () => {
  const select = jest.fn();
  const open = jest.fn();
  const close = jest.fn();
  const view = await renderOverlay(<KiFabMenu label="Actions">{items[0]}</KiFabMenu>);
  expect(screen.queryByRole('button', { name: 'Actions' })).toBeNull();
  await view.rerender(
    overlayTheme(
      <KiFabMenu label="Actions" onKiSelect={select} onKiOpen={open} onKiClose={close}>
        {items}
      </KiFabMenu>,
    ),
  );
  await fireEvent(action('Actions'), 'accessibilityTap');
  expect(open).toHaveBeenCalledTimes(1);
  expect(screen.getAllByRole('menuitem').map((item) => item.props.accessibilityLabel)).toEqual(
    items.slice(0, 6).map((_, index) => 'Action ' + String(index)),
  );
  const row = screen.getByRole('menuitem', { name: 'Action 4' });
  expect(styles(row).minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(row, 'focus');
  expect(select).not.toHaveBeenCalled();
  const dismiss = modal().props.onDismiss as () => void;
  await fireEvent(row, 'accessibilityTap');
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith({ value: '4' });
  expect(close).not.toHaveBeenCalled();
  await act(dismiss);
  expect(close).toHaveBeenCalledTimes(1);
});

it('S3 S8 S15 S17 dismissal follows the scrim and accessibility policy on the same mount', async () => {
  const view = await renderOverlay(
    <KiFabMenu label="Actions" open scrim={false}>
      {items}
    </KiFabMenu>,
  );
  expect(screen.queryByTestId('kimen-overlay-scrim', { includeHiddenElements: true })).toBeNull();
  await view.rerender(
    overlayTheme(
      <KiFabMenu label="Actions" open>
        {items}
      </KiFabMenu>,
    ),
  );
  measurePanel(50, 50, 200, 300);
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
  await view.rerender(
    overlayTheme(
      <KiFabMenu label="Actions" open={false}>
        {items}
      </KiFabMenu>,
    ),
  );
  await view.rerender(
    overlayTheme(
      <KiFabMenu label="Actions" open>
        {items}
      </KiFabMenu>,
    ),
  );
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
});

it('S12 S14 S20 S23 changes trigger and action treatments with state and theme', async () => {
  const measure = measureFrames();
  measure.mockImplementation((callback) => {
    callback(0, 0, 320, 480);
  });
  const view = await renderOverlay(<KiFabMenu label="Actions">{items}</KiFabMenu>, {
    tokens: { 'ki-fab-menu-trigger-bg': '#243568', 'ki-fab-primary-bg': '#981267' },
  });
  expect(styles(action('Actions')).backgroundColor).toBe('#243568');
  measure.mockImplementationOnce((callback) => {
    callback(248, 400, 56, 56);
  });
  await fireEvent.press(action('Actions'));
  const close = screen.getAllByRole('button', { name: 'Close menu' })[0];
  expect(close).toBeDefined();
  const row = () => screen.getByRole('menuitem', { name: 'Action 0' });
  const resting = styles(row()).backgroundColor;
  expect(styles(first(expandedFab())).backgroundColor).toBe('#981267');
  await view.rerender(
    overlayTheme(<KiFabMenu label="Actions">{items}</KiFabMenu>, {
      theme: material,
      scheme: 'dark',
      direction: 'rtl',
      increasedContrast: true,
    }),
  );
  expect(styles(row()).direction).toBe('rtl');
  expect(styles(row()).backgroundColor).not.toBe(resting);
});

it('S10 S25 S26 S27 S28 routes a native link and closes the list', async () => {
  const navigate = jest.fn();
  const select = jest.fn();
  await renderOverlay(
    <KiFabMenu label="Actions" open onKiSelect={select}>
      <KiFabMenuItem href="/archive" value="archive">
        Archive
      </KiFabMenuItem>
      <KiFabMenuItem>Compose</KiFabMenuItem>
    </KiFabMenu>,
    { onNavigate: navigate },
  );
  await fireEvent(screen.getByRole('link', { name: 'Archive' }), 'accessibilityTap');
  expect(navigate).toHaveBeenCalledWith('/archive');
  expect(select).toHaveBeenCalledWith({ value: 'archive' });
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
});

function holdExitAnimation() {
  jest.useFakeTimers();
  const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
  const timing = jest.spyOn(Animated, 'timing').mockImplementation((value, { toValue }) => ({
    start: (finish) => {
      start(finish);
      if (toValue === 1 && value instanceof Animated.Value) {
        value.setValue(1);
        finish?.({ finished: true });
      }
    },
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  return { start, timing };
}

async function layoutAnimatedFabCloser(actionHeight: number | null = 44) {
  await presentAndLayoutFabCloser(actionHeight ?? undefined);
  await act(() => {
    jest.runOnlyPendingTimers();
    jest.runOnlyPendingTimers();
  });
}

async function dismissWithQueuedItemPress(
  close: ReturnType<typeof action>,
  pageX: number,
  pageY: number,
) {
  const item = screen.getByRole('menuitem', { name: 'Report' });
  const release = close.props.onResponderRelease as (event: unknown) => void;
  const queuedClick = item.props.onClick as (event: unknown) => void;
  const touch = {
    persist: jest.fn(),
    currentTarget: { measure: jest.fn() },
    nativeEvent: { pageX, pageY },
  };
  await fireEvent(close, 'responderGrant', touch);
  await act(() => {
    release(touch);
    queuedClick({ currentTarget: item, target: item, nativeEvent: {} });
  });
}

const dismissals = (['android', 'ios'] as const).flatMap((platform) =>
  (['ltr', 'rtl'] as const).flatMap((direction) =>
    [false, true].map((scrim) => ({ platform, direction, scrim })),
  ),
);

it.each(dismissals)(
  'S1 closes from the measured $platform $direction modal trigger with scrim=$scrim before a queued item press',
  async ({ platform, direction, scrim: shade }) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const { start, timing } = holdExitAnimation();
    mockWindowBounds(256, 220);
    const viewport = { x: 1, y: 1, width: 255, height: 219 };
    const x = direction === 'ltr' ? 184 : 16;
    measureFabFrames(
      (callback) => {
        callback(x, 116, 56, 56);
      },
      (callback) => {
        callback(viewport.x, viewport.y, viewport.width, viewport.height);
      },
    );
    const select = jest.fn();
    const itemSelect = jest.fn();
    await renderOverlay(
      <KiFabMenu
        label="Actions"
        position="fixed"
        bottomInset={32}
        scrim={shade}
        onKiSelect={select}
      >
        <KiFabMenuItem onKiSelect={itemSelect}>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction, motion: true },
    );
    await fireEvent.press(action('Actions'));
    await layoutAnimatedFabCloser();
    const controls = expandedFab();
    expect(controls).toHaveLength(1);
    const close = first(controls);
    expect(close.props.accessibilityLabel).toBe('Close menu');
    expect(close).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Close menu' })).toHaveLength(1);
    const opener = first(
      hosts('View').filter(
        (node) =>
          node.props.accessibilityLabel === 'Actions' && typeof node.props.onClick === 'function',
      ),
    );
    expect(opener.props.focusable).toBe(false);
    expect(opener.parent?.props).toMatchObject({
      pointerEvents: 'none',
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(styles(opener.parent ?? opener).opacity).toBe(0);
    const startOffset = direction === 'ltr' ? x - viewport.x : viewport.x + viewport.width - x - 56;
    expect(styles(close.parent ?? close)).toMatchObject({
      position: 'absolute',
      top: 115,
      start: startOffset,
      width: 56,
      height: 56,
    });
    await dismissWithQueuedItemPress(close, x + 28, 144);

    expect(select).not.toHaveBeenCalled();
    expect(itemSelect).not.toHaveBeenCalled();
    expect(timing).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0 }),
    );
    expect(modal().props.visible).toBe(true);
    expect(modalContainer().props.pointerEvents).toBe('none');
    expect(opener.parent?.props.pointerEvents).toBe('none');

    const exit = start.mock.calls.at(-1)?.[0];
    expect(exit).toBeDefined();
    await act(() => {
      exit?.({ finished: true });
    });
    expect(action('Actions')).toBeEnabled();
  },
);

function mockWindowBounds(width: number, height: number) {
  const get = Dimensions.get.bind(Dimensions);
  jest.spyOn(Dimensions, 'get').mockImplementation((target) => ({ ...get(target), width, height }));
}

const placements = [
  { placement: 'below the fold', y: 690, fits: false },
  { placement: 'partially visible', y: 550, fits: false },
  { placement: 'visible', y: 494, fits: true },
].flatMap((placement) =>
  (['ltr', 'rtl'] as const).flatMap((direction) =>
    [false, true].map((scrim) => ({ ...placement, direction, scrim })),
  ),
);

it.each(placements)(
  'S1 a programmatic open can close with a $placement trigger in $direction with scrim=$scrim',
  async ({ direction, scrim: shade, y, fits }) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { timing } = holdExitAnimation();
    const windowHeight = 586;
    mockWindowBounds(328, windowHeight);
    const viewport = { x: 1, y: 1, width: 327, height: 585 };
    const x = 132;
    const inset = 32;
    const size = 56;
    const offset = 16;
    const measure = measureFrames(
      [viewport.x, viewport.y, viewport.width, viewport.height],
      [x, y, size, size],
    );
    measure.mockImplementation((callback) => {
      callback(viewport.x, viewport.y, viewport.width, viewport.height);
    });
    const select = jest.fn();
    const itemSelect = jest.fn();
    await renderOverlay(
      <KiFabMenu
        open
        position="static"
        label="Actions"
        closeLabel="Close actions"
        scrim={shade}
        bottomInset={inset}
        onKiSelect={select}
      >
        <KiFabMenuItem onKiSelect={itemSelect}>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction, motion: true },
    );
    await layoutAnimatedFabCloser();
    const controls = expandedFab();
    expect(controls).toHaveLength(1);
    const close = first(controls);
    expect(close).toBeVisible();
    expect(close.props.accessibilityLabel).toBe('Close actions');
    const bounds = styles(close.parent ?? close);
    const top = viewport.y + Number(bounds.top);
    const left =
      direction === 'rtl'
        ? viewport.x + viewport.width - Number(bounds.start) - Number(bounds.width)
        : viewport.x + Number(bounds.start);
    const end = viewport.x + viewport.width;
    const bottom = viewport.y + viewport.height;

    expect(bounds).toMatchObject({ width: size, height: size });
    expect(top).toBeGreaterThanOrEqual(viewport.y);
    expect(left).toBeGreaterThanOrEqual(viewport.x);
    expect(top + size).toBeLessThanOrEqual(bottom);
    expect(left + size).toBeLessThanOrEqual(end);
    const usableBottom = Math.min(bottom, windowHeight - inset);
    expect(top + size).toBeLessThanOrEqual(usableBottom);
    expect(top).toBe(fits ? y : usableBottom - size);
    expect(left).toBe(fits ? x : direction === 'rtl' ? viewport.x + offset : end - offset - size);

    const panel = screen.getByTestId('kimen-composite-sheet');
    const panelTop = viewport.y + Number(styles(panel).top);
    const panelBottom = panelTop + Number(styles(panel).height);
    expect(panelTop).toBeGreaterThanOrEqual(viewport.y);
    expect(top - panelBottom).toBe(8);

    await dismissWithQueuedItemPress(close, left + size / 2, top + size / 2);

    expect(select).not.toHaveBeenCalled();
    expect(itemSelect).not.toHaveBeenCalled();
    expect(timing).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0 }),
    );
    expect(modal().props.visible).toBe(true);
    expect(modalContainer().props.pointerEvents).toBe('none');
  },
);

it('S1 repositions a programmatically opened closer after host layout and inset changes', async () => {
  holdExitAnimation();
  mockWindowBounds(328, 586);
  const x = 132;
  let triggerY = 300;
  let viewportHeight = 585;
  let viewportTop = 1;
  const measure = measureFrames([x, triggerY, 56, 56]);
  const menu = (open: boolean, bottomInset: number) => (
    <KiFabMenu
      open={open}
      position="static"
      label="Actions"
      bottomInset={bottomInset}
      scrim={false}
    >
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>
  );
  const view = await renderOverlay(menu(false, 32));
  const measureViewport = (callback: (...bounds: number[]) => void) => {
    callback(1, 1, 327, viewportHeight);
  };
  const measureOpener = (callback: (...bounds: number[]) => void) => {
    callback(x, triggerY, 56, 56);
  };
  measure.mockImplementation(measureViewport);
  const expectPositions = (physicalTop: number, panelBottom: number) => {
    const close = first(expandedFab());
    const panel = screen.getByTestId('kimen-composite-sheet');
    expect(styles(close.parent ?? close).top).toBe(physicalTop - viewportTop);
    expect(viewportTop + Number(styles(panel).top) + Number(styles(panel).height)).toBe(
      panelBottom,
    );
  };
  triggerY = 510;
  measure.mockImplementationOnce(measureViewport).mockImplementationOnce(measureOpener);
  await view.rerender(overlayTheme(menu(true, 32)));
  await layoutAnimatedFabCloser();
  expectPositions(498, 490);

  measure.mockImplementationOnce(measureOpener);
  await view.rerender(overlayTheme(menu(true, 64)));
  await layoutAnimatedFabCloser();
  expectPositions(466, 458);

  const panel = screen.getByTestId('kimen-composite-sheet');
  viewportHeight = 480;
  viewportTop = 0;
  await fireEvent(panel.parent ?? panel, 'layout', layout(327, viewportHeight));

  triggerY = 300;
  measure.mockImplementationOnce(measureOpener);
  const opener = first(
    hosts('View').filter(
      ({ props }) => props.accessibilityLabel === 'Actions' && typeof props.onLayout === 'function',
    ),
  );
  // Layout still arrives from the measured opener while it is inert under the modal.
  const relayout = opener.props.onLayout as (event: ReturnType<typeof layout>) => void;
  await act(() => {
    relayout(layout(56, 56));
  });
  await layoutAnimatedFabCloser();
  expectPositions(300, 292);
});

const unmeasuredOpeners = (['ltr', 'rtl'] as const).flatMap((direction) =>
  [false, true].map((scrim) => ({ direction, scrim })),
);

it.each(unmeasuredOpeners)(
  'S1 S13 closes a $direction FAB menu with a zero-sized opener and scrim=$scrim',
  async ({ direction, scrim: shade }) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { timing } = holdExitAnimation();
    mockWindowBounds(328, 586);
    const viewport = { x: 1, y: 1, width: 327, height: 585 };
    const size = 64;
    const inset = 32;
    const margin = 16;
    const measure = measureFrames(
      [viewport.x, viewport.y, viewport.width, viewport.height],
      [0, 0, 0, 0],
    );
    measure.mockImplementation((callback) => {
      callback(0, 0, 0, 0);
    });

    const select = jest.fn();
    const itemSelect = jest.fn();
    await renderOverlay(
      <KiFabMenu
        open
        label="Actions"
        closeLabel="Close actions"
        scrim={shade}
        bottomInset={inset}
        onKiSelect={select}
      >
        <KiFabMenuItem onKiSelect={itemSelect}>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction, motion: true, tokens: { 'ki-fab-size': size } },
    );

    await layoutAnimatedFabCloser();
    const close = first(expandedFab());
    const top = 586 - inset - size;
    const left =
      direction === 'rtl' ? viewport.x + margin : viewport.x + viewport.width - margin - size;
    expect(close).toBeVisible();
    expect(close).toHaveAccessibleName('Close actions');
    expect(styles(close.parent ?? close)).toMatchObject({
      start: viewport.width - margin - size,
      top: top - viewport.y,
      width: size,
      height: size,
    });
    const panel = screen.getByTestId('kimen-composite-sheet');
    expect(styles(panel).maxHeight).toBe(top - viewport.y - 8);

    await dismissWithQueuedItemPress(close, left + size / 2, top + size / 2);
    expect(select).not.toHaveBeenCalled();
    expect(itemSelect).not.toHaveBeenCalled();
    expect(timing).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0 }),
    );
    expect(modalContainer().props.pointerEvents).toBe('none');
  },
);

it('S1 S13 keeps the opener probe hidden until a fitting measurement arrives before the first frame', async () => {
  mockWindowBounds(328, 586);
  const measure = measureFrames([1, 1, 327, 585]);
  let finishMeasure: ((...bounds: number[]) => void) | undefined;
  measure.mockImplementationOnce((callback) => {
    finishMeasure = callback;
  });

  await renderOverlay(
    <KiFabMenu open label="Actions" bottomInset={32} scrim={false}>
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>,
  );
  const close = () => first(expandedFab());
  const panel = screen.getByTestId('kimen-composite-sheet');
  expect(close()).not.toBeVisible();
  expect(styles(close().parent ?? close()).top).toBe(481);
  expect(styles(panel).maxHeight).toBe(473);

  await act(() => {
    expect(finishMeasure).toBeDefined();
    finishMeasure?.(132, 300, 56, 56);
  });
  await layoutFabCloser();
  expect(close()).toBeVisible();

  expect(styles(close().parent ?? close())).toMatchObject({ top: 299, start: 131 });
  expect(styles(panel).maxHeight).toBe(291);
  await fireEvent.press(close());
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
});

it('S13 flips the stack below a late top-edge opener without hiding the actions', async () => {
  mockWindowBounds(328, 586);
  const measure = measureFrames([1, 1, 327, 585]);
  let finishMeasure: ((...bounds: number[]) => void) | undefined;
  measure.mockImplementationOnce((callback) => {
    finishMeasure = callback;
  });
  await renderOverlay(
    <KiFabMenu open label="Actions" bottomInset={32}>
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>,
  );

  await act(() => {
    expect(finishMeasure).toBeDefined();
    finishMeasure?.(132, 1, 56, 56);
  });
  await layoutFabCloser();
  const panel = screen.getByTestId('kimen-composite-sheet');
  const close = first(expandedFab());
  expect(styles(close.parent ?? close).top).toBe(0);
  expect(styles(panel)).toMatchObject({ top: 64, maxHeight: 489 });
});

it('S1 S13 lays out the fallback first when the opener is measured before the viewport', async () => {
  mockWindowBounds(328, 424);
  let finishViewport: ((...bounds: number[]) => void) | undefined;
  measureFabFrames(
    (callback) => {
      callback(132, 141, 56, 56);
    },
    (callback) => {
      finishViewport = callback;
    },
  );
  await renderOverlay(
    <KiFabMenu open label="Actions">
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>,
  );
  const close = first(expandedFab());
  expect(close).not.toBeVisible();

  await act(() => {
    expect(finishViewport).toBeDefined();
    finishViewport?.(1, 1, 327, 423);
  });
  expect(first(expandedFab())).toBe(close);
  const wrapper = close.parent ?? close;
  expect(close).not.toBeVisible();
  expect(styles(wrapper)).toMatchObject({ start: 255, top: 351 });

  await layoutFabCloser();
  expect(close).toBeVisible();
  expect(styles(wrapper)).toMatchObject({ start: 131, top: 140 });
});

it.each([false, true])(
  'S1 S13 waits for native onShow and the first visible frame when show is delayed=%s',
  async (delayedShow) => {
    jest.useFakeTimers();
    const frames: Parameters<typeof requestAnimationFrame>[0][] = [];
    jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => frames.push(callback));
    mockWindowBounds(328, 424);
    let openingOpacity: Animated.Value | undefined;
    jest.spyOn(Animated, 'timing').mockImplementation((value, { toValue }) => ({
      start: () => {
        if (toValue === 1 && value instanceof Animated.Value) openingOpacity = value;
      },
      stop: jest.fn(),
      reset: jest.fn(),
    }));
    measureFabFrames(
      (callback) => {
        callback(132, 90, 56, 56);
      },
      (callback) => {
        callback(1, 1, 327, 423);
      },
    );
    await renderOverlay(
      <KiFabMenu open label="Actions">
        <KiFabMenuItem>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      { motion: true },
    );
    const close = first(expandedFab());
    const wrapper = close.parent ?? close;
    expect(styles(wrapper).top).toBe(351);
    if (!delayedShow) await fireEvent(modal(), 'show');
    await layoutFabFirstAction();
    await act(() => {
      expect(openingOpacity).toBeDefined();
      openingOpacity?.setValue(0.25);
    });
    expect(styles(wrapper).top).toBe(351);

    const advanceFrame = async () => {
      await act(() => {
        frames.shift()?.(jest.now());
      });
    };
    if (delayedShow) {
      await advanceFrame();
      await advanceFrame();
      expect(styles(wrapper).top).toBe(351);
      await fireEvent(modal(), 'show');
    }
    expect(close).not.toBeVisible();
    await advanceFrame();
    expect(close).toBeVisible();
    expect(styles(wrapper).top).toBe(89);
  },
);

it.each([
  { direction: 'ltr', qualified: false },
  { direction: 'rtl', qualified: false },
  { direction: 'ltr', qualified: true },
  { direction: 'rtl', qualified: true },
] as const)(
  'S1 S13 commits placement at the first visible frame in $direction, qualified=$qualified',
  async ({ direction, qualified }) => {
    holdExitAnimation();
    const frames: Parameters<typeof requestAnimationFrame>[0][] = [];
    jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback) => frames.push(callback));
    mockWindowBounds(100, 144);
    measureFabFrames(
      (callback) => {
        callback(0, 0, 56, 56);
      },
      (callback) => {
        callback(0, 0, 100, 144);
      },
    );
    await renderOverlay(
      <KiFabMenu open label="Actions">
        <KiFabMenuItem>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      {
        direction,
        motion: true,
        tokens: { 'ki-layout-spacing-md': 28, 'ki-fab-menu-trigger-gap': 8 },
      },
    );
    await presentAndLayoutFabCloser(qualified ? 44 : undefined);
    const captureFrame = async () => {
      await act(() => {
        frames.shift()?.(jest.now());
      });
      const close = first(expandedFab());
      expect(close).toBeVisible();
      return Number(styles(close.parent ?? close).top);
    };
    const firstVisible = await captureFrame();
    await layoutFabFirstAction();
    const afterShortLayout = await captureFrame();
    await fireEvent(screen.getByRole('menuitem', { name: 'Report' }), 'layout', layout(44, 96));
    const afterWrap = await captureFrame();
    await fireEvent(screen.getByRole('menuitem', { name: 'Report' }), 'layout', layout(100, 44));
    const afterWiderLayout = await captureFrame();

    expect([firstVisible, afterShortLayout, afterWrap, afterWiderLayout]).toEqual(
      qualified ? [0, 0, 88, 88] : [88, 88, 88, 88],
    );
  },
);

it('S1 S13 starts a programmatic reopening at the fallback and discards the previous request', async () => {
  mockWindowBounds(328, 586);
  const requests: ((...bounds: number[]) => void)[] = [];
  const measure = measureFrames([1, 1, 327, 585]);
  measure.mockImplementationOnce((callback) => {
    callback(132, 231, 56, 56);
  });
  const menu = (open: boolean) => (
    <KiFabMenu open={open} label="Actions" bottomInset={32}>
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>
  );
  const view = await renderOverlay(menu(true));
  await layoutFabCloser();
  measure.mockImplementation(function (this: { props: { accessibilityLabel?: string } }, callback) {
    if (this.props.accessibilityLabel === 'Actions') requests.push(callback);
    else callback(1, 1, 327, 585);
  });
  const close = () => first(expandedFab());
  const top = () => styles(close().parent ?? close()).top;
  expect(top()).toBe(230);

  const opener = first(
    hosts('View').filter(({ props }) => props.accessibilityLabel === 'Actions' && props.onLayout),
  );
  await act(() => {
    const relayout = opener.props.onLayout as (event: ReturnType<typeof layout>) => void;
    relayout(layout(56, 56));
  });
  await view.rerender(overlayTheme(menu(false)));
  await view.rerender(overlayTheme(menu(true)));
  expect(top()).toBe(481);

  await act(() => {
    first(requests)(132, 231, 56, 56);
  });
  expect(top()).toBe(481);
  await act(() => requests.at(-1)?.(132, 310, 56, 56));
  await layoutFabCloser();
  expect(top()).toBe(309);
});

const shortFallbacks = (['ltr', 'rtl'] as const).flatMap((direction) =>
  [80, 50, 32, 12].map((height) => ({ direction, height })),
);

it.each([44, 58])(
  'S13 holds a stable placement as the first action wraps, initial height %s',
  async (initialHeight) => {
    holdExitAnimation();
    mockWindowBounds(100, 120);
    measureFabFrames(
      (callback) => {
        callback(0, 0, 56, 56);
      },
      (callback) => {
        callback(0, 0, 100, 120);
      },
    );
    const settings = { tokens: { 'ki-layout-spacing-md': 28, 'ki-fab-menu-trigger-gap': 8 } };
    const menu = (title: string) => (
      <KiFabMenu open label="Actions">
        <KiFabMenuItem key={title}>{title}</KiFabMenuItem>
        <KiFabMenuItem key="folder">Folder</KiFabMenuItem>
      </KiFabMenu>
    );
    const title = 'A long report title that wraps';
    const view = await renderOverlay(menu(title), settings);
    const top = () => {
      const close = first(expandedFab());
      return Number(styles(close.parent ?? close).top);
    };
    const reportLayout = async (width: number, height: number) => {
      await fireEvent(
        screen.getByRole('menuitem', { name: title }),
        'layout',
        layout(width, height),
      );
    };
    await reportLayout(100, 44);
    expect(first(expandedFab())).not.toBeVisible();
    await reportLayout(44, initialHeight);
    await layoutAnimatedFabCloser(null);
    expect(top()).toBe(initialHeight === 44 ? 0 : 64);
    const positions = [top()];
    for (let cycle = 0; cycle < 12; cycle += 1) {
      const port = first(hosts('RCTScrollView'));
      const { paddingHorizontal } = styles({ props: { style: port.props.contentContainerStyle } });
      const actionWidth = 100 - 2 * Number(paddingHorizontal);
      await reportLayout(actionWidth, actionWidth === 44 ? 70 : 44);
      positions.push(top());
    }
    expect(
      positions.filter((position, index) => index > 0 && position !== positions[index - 1]),
    ).toEqual(initialHeight === 44 ? [64] : []);
    expect(top()).toBe(64);

    await view.rerender(overlayTheme(menu(title), settings));
    expect(top()).toBe(64);
    await view.rerender(overlayTheme(menu('Report'), settings));
    await layoutAnimatedFabCloser();
    expect(top()).toBe(0);
  },
);

it.each([44, 96])(
  'S13 remeasures a returning action set before deciding placement, prior height %s',
  async (priorHeight) => {
    holdExitAnimation();
    mockWindowBounds(100, 144);
    measureFabFrames(
      (callback) => {
        callback(0, 0, 56, 56);
      },
      (callback) => {
        callback(0, 0, 100, 144);
      },
    );
    const report = <KiFabMenuItem>Report</KiFabMenuItem>;
    // Same visible text and the same slot, with a different authored action instance.
    const replacement = <KiFabMenuItem>Report</KiFabMenuItem>;
    const folder = <KiFabMenuItem key="folder">Folder</KiFabMenuItem>;
    const settings = { tokens: { 'ki-layout-spacing-md': 28, 'ki-fab-menu-trigger-gap': 8 } };
    const menu = (item: typeof report) => (
      <KiFabMenu open label="Actions">
        {item}
        {folder}
      </KiFabMenu>
    );
    const view = await renderOverlay(menu(report), settings);
    await layoutAnimatedFabCloser(priorHeight);
    const top = () => {
      const close = first(expandedFab());
      return Number(styles(close.parent ?? close).top);
    };
    expect(top()).toBe(priorHeight === 44 ? 0 : 88);
    const previousLayout = screen.getByRole('menuitem', { name: 'Report' }).props.onLayout as (
      event: ReturnType<typeof layout>,
    ) => void;

    await view.rerender(overlayTheme(menu(replacement), settings));
    await view.rerender(overlayTheme(menu(report), settings));
    expect(styles(screen.getByTestId('kimen-composite-sheet')).width).toBe(100);

    if (priorHeight === 96) await layoutFabFirstAction();
    else
      await act(() => {
        previousLayout(layout(44, 44));
      });
    await act(() => {
      jest.runOnlyPendingTimers();
    });
    expect(top()).toBe(priorHeight === 96 ? 0 : 88);
  },
);

it('S13 reduces an oversized trigger gap only at the fallback so one action fits', async () => {
  mockWindowBounds(320, 100);
  measureFabFrames(
    (callback) => {
      callback(4, 0, 56, 56);
    },
    (callback) => {
      callback(0, 0, 320, 100);
    },
  );
  await renderOverlay(
    <KiFabMenu open label="Actions">
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>,
    { tokens: { 'ki-fab-menu-trigger-gap': 44, 'ki-fab-menu-item-height': 44 } },
  );

  await layoutFabCloser();
  const close = first(expandedFab());
  const panel = screen.getByTestId('kimen-composite-sheet');
  expect(styles(close.parent ?? close)).toMatchObject({ top: 44, start: 248, height: 56 });
  expect(styles(panel)).toMatchObject({ maxHeight: 44, top: 0, start: 0 });

  const scrollport = first(hosts('RCTScrollView'));
  const { paddingTop, paddingVertical, padding } = styles({
    props: { style: scrollport.props.contentContainerStyle },
  });
  const actionHeight = Number(styles(screen.getByRole('menuitem', { name: 'Report' })).minHeight);
  expect(actionHeight).toBe(44);
  expect(Number(paddingTop ?? paddingVertical ?? padding ?? 0) + actionHeight).toBeLessThanOrEqual(
    Number(styles(panel).maxHeight),
  );
});

it('S13 fits the laid-out first action before keeping fallback clearance or padding', async () => {
  mockWindowBounds(100, 120);
  measureFabFrames(
    (callback) => {
      callback(4, 0, 56, 56);
    },
    (callback) => {
      callback(0, 0, 100, 120);
    },
  );
  await renderOverlay(
    <KiFabMenu open label="Actions">
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>,
    { tokens: { 'ki-fab-menu-trigger-gap': 80, 'ki-layout-spacing-md': 64 } },
  );
  await layoutFabCloser();
  const action = screen.getByRole('menuitem', { name: 'Report' });
  const panel = screen.getByTestId('kimen-composite-sheet');
  await fireEvent(action, 'layout', layout(60, 62));

  const close = first(expandedFab());
  const closeTop = Number(styles(close.parent ?? close).top);
  const stackBottom = Number(styles(panel).top) + Number(styles(panel).height);
  const scrollport = first(hosts('RCTScrollView'));
  const padding = () => styles({ props: { style: scrollport.props.contentContainerStyle } });
  expect(Number(styles(panel).maxHeight)).toBe(62);
  expect(closeTop - stackBottom).toBe(2);
  expect(padding()).toMatchObject({ paddingVertical: 0, paddingHorizontal: 20 });

  await fireEvent(action, 'layout', layout(60, 72));
  expect(styles(panel)).toMatchObject({ maxHeight: 64, top: 0 });
  expect(padding()).toMatchObject({ paddingVertical: 0, paddingHorizontal: 0 });
  expect(scrollport.props.scrollEnabled).not.toBe(false);
});

const placementInputs = fc.record({
  width: fc.integer({ min: 30, max: 900 }),
  height: fc.integer({ min: 30, max: 900 }),
  insets: fc.tuple(fc.nat(899), fc.nat(899), fc.nat(899), fc.nat(899), fc.nat(899)),
  gap: fc.nat(92),
  itemHeight: fc.integer({ min: 44, max: 72 }),
  opener: fc.constantFrom(
    'zero',
    'absent',
    'late',
    'top',
    'bottom',
    'center',
    'partial',
    'off-screen',
    'stale',
  ),
});

const openingProfiles = unmeasuredOpeners.flatMap((profile) =>
  (['touch', 'programmatic'] as const).map((opening) => ({ ...profile, opening })),
);

async function relayFabLayout(size: number) {
  const opener = first(
    hosts('View').filter(({ props }) => props.accessibilityLabel === 'Actions' && props.onLayout),
  );
  await act(() => {
    const relayout = opener.props.onLayout as (event: ReturnType<typeof layout>) => void;
    relayout(layout(size, size));
  });
}

it.each(openingProfiles)(
  'S1 S13 property checks $opening placement in $direction with scrim=$scrim',
  async ({ direction, scrim: shade, opening }) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { start } = holdExitAnimation();
    const originalWindow = Dimensions.get('window');
    let window = originalWindow;
    jest.spyOn(Dimensions, 'get').mockImplementation(() => window);
    const side = 56;

    await fc.assert(
      fc.asyncProperty(
        placementInputs,
        async ({ width, height, insets, gap, itemHeight, opener }) => {
          window = { ...originalWindow, width, height };
          // Native measurements can refine the window by at most 1 dp on each axis.
          const x = insets[0] % 2;
          const y = insets[1] % 2;
          const usableWidth = width - Math.max(x, insets[2] % 2);
          const viewportHeight = height - Math.max(y, insets[3] % 2);
          const hostInset = insets[4] % (height - y);
          const usableBottom = Math.min(y + viewportHeight, height - hostInset);
          const usableHeight = usableBottom - y;
          fc.pre(
            opener !== 'stale' || (usableWidth >= side && usableHeight >= side + itemHeight + gap),
          );
          const select = jest.fn();
          const itemSelect = jest.fn();
          const requests: ((...bounds: number[]) => void)[] = [];
          measureFabFrames(
            (callback) => {
              requests.push(callback);
            },
            (callback) => {
              callback(x, y, usableWidth, viewportHeight);
            },
          ).mockClear();
          start.mockClear();

          const settings = {
            direction,
            motion: true,
            tokens: {
              'ki-fab-menu-trigger-gap': gap,
              'ki-fab-menu-item-height': itemHeight,
            },
          };
          const menu = (open: boolean) => (
            <KiFabMenu
              open={open}
              label="Actions"
              bottomInset={hostInset}
              scrim={shade}
              onKiSelect={select}
            >
              <KiFabMenuItem onKiSelect={itemSelect}>Report</KiFabMenuItem>
              <KiFabMenuItem>Folder</KiFabMenuItem>
            </KiFabMenu>
          );
          const view = await renderOverlay(menu(opener === 'stale'), settings);
          const close = () => first(expandedFab());
          const bounds = () => {
            const button = close();
            const position = styles(button.parent ?? button);
            const buttonWidth = Number(position.width);
            return {
              left:
                direction === 'ltr'
                  ? x + Number(position.start)
                  : x + usableWidth - Number(position.start) - buttonWidth,
              top: y + Number(position.top),
              width: buttonWidth,
              height: Number(position.height),
            };
          };
          try {
            const stale = opener === 'stale' ? first(requests) : undefined;
            if (stale) {
              await fireEvent(
                screen.getByRole('menuitem', { name: 'Report' }),
                'layout',
                layout(44, itemHeight),
              );
              await relayFabLayout(side);
              await act(() => requests.at(-1)?.(x, y, side, side));
              await layoutAnimatedFabCloser(itemHeight);
              expect(bounds()).toEqual({ left: x, top: y, width: side, height: side });
              await view.rerender(overlayTheme(menu(false), settings));
              if (opening === 'touch') {
                const finishExit = start.mock.calls.at(-1)?.[0];
                await act(() => {
                  finishExit?.({ finished: true });
                });
              }
            }
            const earlierRequests = requests.length;
            if (opening === 'touch') await fireEvent.press(action('Actions'));
            else await view.rerender(overlayTheme(menu(true), settings));
            expect(requests.length).toBeGreaterThan(earlierRequests);
            await fireEvent(
              screen.getByRole('menuitem', { name: 'Report' }),
              'layout',
              layout(44, itemHeight),
            );

            const initial = bounds();
            expect(initial.width).toBe(Math.min(side, usableWidth));
            expect(initial.height).toBe(Math.min(side, usableHeight));
            const endMargin = Math.min(16, usableWidth - initial.width);
            expect(initial.left).toBe(
              direction === 'ltr' ? x + usableWidth - initial.width - endMargin : x + endMargin,
            );
            const bottomMargin = Math.min(
              16,
              Math.max(0, usableHeight - initial.height - itemHeight - gap),
            );
            expect(initial.top).toBe(usableBottom - initial.height - bottomMargin);
            const latest = requests.at(-1);
            if (stale) {
              await act(() => {
                stale(x, usableBottom - side, side, side);
              });
              expect(bounds()).toEqual(initial);
            }
            if (opener === 'late') {
              await layoutAnimatedFabCloser(itemHeight);
              await relayFabLayout(side);
              expect(requests.at(-1)).not.toBe(latest);
              await act(() => latest?.(x, usableBottom - side, side, side));
              expect(bounds().top).toBe(usableBottom - initial.height);
            }

            const candidateTop =
              opener === 'bottom'
                ? usableBottom - side
                : opener === 'partial'
                  ? y - 1
                  : opener === 'off-screen'
                    ? usableBottom + 1
                    : opener === 'center'
                      ? y + Math.floor((usableHeight - side) / 2)
                      : y;
            const candidateSize = opener === 'zero' ? 0 : side;
            if (opener !== 'absent') {
              await act(() => requests.at(-1)?.(x, candidateTop, candidateSize, candidateSize));
            }
            if (opener !== 'late') await layoutAnimatedFabCloser(itemHeight);
            const above = candidateTop - y;
            const below = usableBottom - candidateTop - side;
            const contained =
              opener !== 'absent' &&
              opener !== 'late' &&
              candidateSize > 0 &&
              usableWidth >= side &&
              above >= 0 &&
              below >= 0;
            const room = Math.max(above, below) - gap;
            const fits = contained && room >= itemHeight;
            const fallback = { ...initial, top: usableBottom - initial.height };
            const placed = bounds();
            expect(placed).toEqual(
              fits ? { left: x, top: candidateTop, width: side, height: side } : fallback,
            );
            expect(close()).toBeVisible();
            expect(placed.left).toBeGreaterThanOrEqual(x);
            expect(placed.left + placed.width).toBeLessThanOrEqual(x + usableWidth);
            expect(placed.top).toBeGreaterThanOrEqual(y);
            expect(placed.top + placed.height).toBeLessThanOrEqual(usableBottom);
            expect(styles(close())).toMatchObject({ width: placed.width, height: placed.height });

            const panel = screen.getByTestId('kimen-composite-sheet');
            const maxHeight = Number(styles(panel).maxHeight);
            if (usableHeight >= placed.height + itemHeight) expect(maxHeight).toBeGreaterThan(0);
            if (maxHeight > 0) {
              const panelHeight = Math.min(maxHeight, 96);
              const geometry = styles(panel);
              const opensAbove = !fits || above > below;
              const panelTop =
                y + Number(geometry.top) + (opensAbove ? maxHeight - panelHeight : 0);
              expect(panelTop).toBeGreaterThanOrEqual(y);
              expect(panelTop + panelHeight).toBeLessThanOrEqual(usableBottom);
              const expectedGap = fits
                ? gap
                : Math.min(gap, Math.max(0, placed.top - y - itemHeight));
              expect(
                opensAbove
                  ? placed.top - panelTop - panelHeight
                  : panelTop - placed.top - placed.height,
              ).toBe(expectedGap);
            }

            await dismissWithQueuedItemPress(
              close(),
              placed.left + placed.width / 2,
              placed.top + placed.height / 2,
            );
            expect(select).not.toHaveBeenCalled();
            expect(itemSelect).not.toHaveBeenCalled();
            expect(modalContainer().props.pointerEvents).toBe('none');
          } finally {
            await view.unmount();
          }
        },
      ),
      { seed: 283128, numRuns: 256 },
    );
  },
  180_000,
);

it.each(shortFallbacks)(
  'S13 confines the $direction fallback hit surface to $height dp of inset-adjusted height',
  async ({ direction, height }) => {
    mockWindowBounds(328, 170);
    const viewport = { x: 1, y: 1, width: 327, height: 169 };
    measureFrames([viewport.x, viewport.y, viewport.width, viewport.height], [132, 190, 56, 56]);

    await renderOverlay(
      <KiFabMenu open label="Actions" scrim={false} bottomInset={170 - viewport.y - height}>
        <KiFabMenuItem>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction, theme: material },
    );

    await layoutFabCloser();
    const close = first(expandedFab());
    const position = styles(close.parent ?? close);
    const control = styles(close);
    expect(close).toBeVisible();
    expect(Number(position.top)).toBeGreaterThanOrEqual(0);
    expect(Number(position.top) + Number(position.height)).toBeLessThanOrEqual(height);
    expect(control.height).toBe(Math.min(56, height));
    expect(control.height).toBe(position.height);
    expect(control.minHeight).toBeLessThanOrEqual(height);
    expect(control.minHeight).toBeGreaterThanOrEqual(Math.min(44, height));
    expect(
      2 * (Number(control.paddingVertical) + Number(control.borderWidth ?? 0)),
    ).toBeLessThanOrEqual(height);
    expect(position.start).toBe(viewport.width - 16 - 56);
    expect(styles(screen.getByTestId('kimen-composite-sheet')).maxHeight).toBe(
      Math.max(0, height - 56),
    );
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S1 requests entry focus for each %s opening during an interrupted exit',
  async (direction) => {
    const { timing } = holdExitAnimation();
    const { focus, nativeTag, restore } = mockScreenReaderTarget('Close menu');
    const onKiClose = jest.fn();
    const settings = { direction, motion: true };
    const menu = (open: boolean) => (
      <KiFabMenu open={open} label="Actions" onKiClose={onKiClose}>
        {items}
      </KiFabMenu>
    );
    try {
      const view = await renderOverlay(menu(true), settings);
      await layoutAnimatedFabCloser();
      const nativeModal = modal();
      expect(focus).toHaveBeenCalledTimes(1);

      await view.rerender(overlayTheme(menu(false), settings));
      expect(timing).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: 0 }),
      );
      expect(nativeModal.props.visible).toBe(true);
      await view.rerender(overlayTheme(menu(true), settings));
      await act(() => {
        jest.runOnlyPendingTimers();
      });

      expect(modal()).toBe(nativeModal);
      expect(first(expandedFab())).toBeVisible();
      expect(onKiClose).not.toHaveBeenCalled();
      expect(focus.mock.calls).toEqual([[nativeTag], [nativeTag]]);
      await fireEvent(nativeModal, 'show');
      expect(focus).toHaveBeenCalledTimes(2);
    } finally {
      restore();
    }
  },
);
