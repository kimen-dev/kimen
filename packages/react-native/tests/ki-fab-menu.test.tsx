// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Animated, Platform } from 'react-native';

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

const dismissals = (['android', 'ios'] as const).flatMap((platform) =>
  (['ltr', 'rtl'] as const).flatMap((direction) =>
    [false, true].map((scrim) => ({ platform, direction, scrim })),
  ),
);

it.each(dismissals)(
  'S1 closes from the measured $platform $direction modal trigger with scrim=$scrim before a queued item press',
  async ({ platform, direction, scrim: shade }) => {
    jest.replaceProperty(Platform, 'OS', platform);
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
    const item = screen.getByRole('menuitem', { name: 'Report' });
    const release = close.props.onResponderRelease as (event: unknown) => void;
    const queuedClick = item.props.onClick as (event: unknown) => void;
    const touch = {
      persist: jest.fn(),
      currentTarget: { measure: jest.fn() },
      nativeEvent: { pageX: x + 28, pageY: 144 },
    };
    await fireEvent(close, 'responderGrant', touch);
    await act(() => {
      release(touch);
      queuedClick({ currentTarget: item, target: item, nativeEvent: {} });
    });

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
