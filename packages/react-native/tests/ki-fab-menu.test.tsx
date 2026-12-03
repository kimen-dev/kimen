// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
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
  material,
  measureFrames,
  measurePanel,
  modal,
  modalContainer,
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
    const viewport = { x: 4, y: 12, width: 248, height: 200 };
    const x = direction === 'ltr' ? 184 : 16;
    const measure = measureFrames();
    measure.mockImplementation((callback) => {
      callback(viewport.x, viewport.y, viewport.width, viewport.height);
    });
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
    measure.mockImplementationOnce((callback) => {
      callback(x, 116, 56, 56);
    });
    await fireEvent.press(action('Actions'));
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
      top: 104,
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
    const viewport = { x: 4, y: 24, width: 320, height: 550 };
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
    expect(top).toBe(fits ? y : usableBottom - offset - size);
    expect(left).toBe(fits ? x : direction === 'rtl' ? viewport.x + offset : end - offset - size);

    const panel = screen.getByTestId('kimen-composite-sheet');
    const panelHeight = 144;
    await fireEvent(panel, 'layout', layout(176, panelHeight));
    const panelBottom = bottom - Number(styles(panel).bottom);
    expect(panelBottom - panelHeight).toBeGreaterThanOrEqual(viewport.y);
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
  mockWindowBounds(328, 586);
  const x = 132;
  let triggerY = 300;
  let viewportHeight = 550;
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
    callback(4, 24, 320, viewportHeight);
  };
  const measureOpener = (callback: (...bounds: number[]) => void) => {
    callback(x, triggerY, 56, 56);
  };
  measure.mockImplementation(measureViewport);
  const expectPositions = (physicalTop: number, panelBottom: number) => {
    const close = first(expandedFab());
    const panel = screen.getByTestId('kimen-composite-sheet');
    expect(styles(close.parent ?? close).top).toBe(physicalTop - 24);
    expect(24 + viewportHeight - Number(styles(panel).bottom)).toBe(panelBottom);
  };
  triggerY = 510;
  measure.mockImplementationOnce(measureViewport).mockImplementationOnce(measureOpener);
  await view.rerender(overlayTheme(menu(true, 32)));
  expectPositions(482, 474);

  measure.mockImplementationOnce(measureOpener);
  await view.rerender(overlayTheme(menu(true, 64)));
  expectPositions(450, 442);

  const panel = screen.getByTestId('kimen-composite-sheet');
  viewportHeight = 480;
  await fireEvent(panel.parent ?? panel, 'layout', layout(320, viewportHeight));
  expectPositions(432, 424);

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
    const viewport = { x: 4, y: 24, width: 320, height: 550 };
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

    const close = first(expandedFab());
    const top = 586 - inset - margin - size;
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

it('S1 S13 uses the fallback until a fitting opener measurement arrives', async () => {
  mockWindowBounds(328, 586);
  const measure = measureFrames([4, 24, 320, 550]);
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
  expect(close()).toBeVisible();
  expect(styles(close().parent ?? close()).top).toBe(458);
  expect(styles(panel).maxHeight).toBe(450);

  await act(() => {
    expect(finishMeasure).toBeDefined();
    finishMeasure?.(132, 300, 56, 56);
  });

  expect(styles(close().parent ?? close())).toMatchObject({ top: 276, start: 128 });
  expect(styles(panel).maxHeight).toBe(268);
  await fireEvent.press(close());
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
});

const shortFallbacks = (['ltr', 'rtl'] as const).flatMap((direction) =>
  [80, 50, 32, 12].map((height) => ({ direction, height })),
);

it.each(shortFallbacks)(
  'S13 confines the $direction fallback hit surface to $height dp of inset-adjusted height',
  async ({ direction, height }) => {
    mockWindowBounds(328, 170);
    const viewport = { x: 4, y: 24, width: 320, height: 128 };
    measureFrames([viewport.x, viewport.y, viewport.width, viewport.height], [132, 190, 56, 56]);

    await renderOverlay(
      <KiFabMenu open label="Actions" scrim={false} bottomInset={170 - viewport.y - height}>
        <KiFabMenuItem>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction, theme: material },
    );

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
    expect(position.start).toBe(248);
    expect(styles(screen.getByTestId('kimen-composite-sheet')).maxHeight).toBe(
      Math.max(0, height - 56 - 8),
    );
  },
);
