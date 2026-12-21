// @native:ki-fab-menu
// @spec:128-ki-fab-menu
// @spec:283-react-native-overlay-composites
import { expect, it, jest } from '@jest/globals';
import type { ReactNode } from 'react';

import {
  act,
  fireEvent,
  isHiddenFromAccessibility,
  screen,
  within,
} from '@testing-library/react-native';
import { Animated, Dimensions, Platform } from 'react-native';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { compositeTests } from './composite-support.js';
import {
  action,
  expandedFab,
  first,
  hosts,
  material,
  mockScreenReaderTarget,
  modal,
  modalContainer,
  scrim,
  styles,
} from './overlay-support.js';
import { state, svgStrokeColor } from './support.js';

const { overlayTheme, renderOverlay } = compositeTests('ki-fab', 'ki-fab-menu', 'ki-fab-menu-item');

const items = Array.from({ length: 7 }, (_, index) => (
  <KiFabMenuItem key={index} value={String(index)}>
    Action {index}
  </KiFabMenuItem>
));

it('[128 S7] [128 S32] [283 S7] opens once and requests focus on the first action after late actions arrive', async () => {
  const { focus, nativeTag, restore } = mockScreenReaderTarget('Action 0');
  const onKiOpen = jest.fn();
  const menu = (count: number, open = true) => (
    <KiFabMenu open={open} label="Create" onKiOpen={onKiOpen}>
      {items.slice(0, count)}
    </KiFabMenu>
  );
  try {
    const view = await renderOverlay(menu(0));
    await view.rerender(overlayTheme(menu(1)));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onKiOpen).not.toHaveBeenCalled();
    await view.rerender(overlayTheme(menu(2)));
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    expect(onKiOpen).toHaveBeenCalledTimes(1);
    await fireEvent(modal(), 'show');
    expect(focus.mock.calls).toEqual([[nativeTag]]);
    await view.rerender(overlayTheme(menu(3)));
    expect(onKiOpen).toHaveBeenCalledTimes(1);
    expect(focus.mock.calls).toEqual([[nativeTag]]);
  } finally {
    restore();
  }
});

it('[128 S32] [283 S7] cancels the pending opening when the host withdraws it', async () => {
  const onKiOpen = jest.fn();
  const view = await renderOverlay(<KiFabMenu open label="Create" onKiOpen={onKiOpen} />);
  await view.rerender(overlayTheme(<KiFabMenu open={false} label="Create" onKiOpen={onKiOpen} />));
  await view.rerender(
    overlayTheme(
      <KiFabMenu open={false} label="Create" onKiOpen={onKiOpen}>
        {items}
      </KiFabMenu>,
    ),
  );
  expect(screen.queryByRole('menu')).toBeNull();
  expect(onKiOpen).not.toHaveBeenCalled();
});

it('[128 S30] an initially open native menu enters through its in-modal close control', async () => {
  const { focus, nativeTag, restore } = mockScreenReaderTarget('Close actions');
  try {
    await renderOverlay(
      <KiFabMenu open label="Actions" closeLabel="Close actions">
        {items}
      </KiFabMenu>,
    );
    expect(focus).not.toHaveBeenCalled();
    await fireEvent(modal(), 'show');
    expect(screen.getByRole('menuitem', { name: 'Action 0' })).toBeVisible();
    expect(focus).toHaveBeenCalledWith(nativeTag);
  } finally {
    restore();
  }
});

it.each(['programmatic', 'touch'] as const)(
  '[128 S31] [128 S33] requests first action focus before reporting a %s opening',
  async (opening) => {
    const { focus, nativeTag, restore } = mockScreenReaderTarget('Action 0');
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
      expect(onOpen).not.toHaveBeenCalled();
      expect(focus).not.toHaveBeenCalled();
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledWith(nativeTag);
      expect(onOpen).toHaveBeenCalledTimes(1);
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledTimes(1);
    } finally {
      restore();
    }
  },
);

it.each(['android', 'ios'] as const)(
  '[128 S5] keeps Create visible and disabled with one action on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const open = jest.fn();
    const view = await renderOverlay(
      <KiFabMenu label="Create" onKiOpen={open}>
        {items[0]}
      </KiFabMenu>,
    );
    // RNTL's role query does not include Android's screenReaderFocusable hosts.
    const disabledCreate = { name: 'Create', disabled: true };
    const trigger =
      platform === 'android'
        ? first(
            screen.container.queryAll(
              (node) =>
                !isHiddenFromAccessibility(node) &&
                node.props.accessibilityRole === 'button' &&
                node.props.accessibilityLabel === disabledCreate.name &&
                state(node).disabled === disabledCreate.disabled &&
                node.props.screenReaderFocusable === true &&
                node.props.importantForAccessibility === 'yes',
            ),
          )
        : screen.getByRole('button', disabledCreate);
    expect(trigger.props.focusable).toBe(false);
    expect(trigger.props.accessible).toBe(platform === 'ios');
    expect(trigger).toBeVisible();
    expect(trigger).toBeDisabled();
    await fireEvent.press(trigger);
    await fireEvent(trigger, 'accessibilityTap');
    expect(open).not.toHaveBeenCalled();
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Close menu' })).toBeNull();

    await view.rerender(
      overlayTheme(
        <KiFabMenu label="Create" onKiOpen={open}>
          {items}
        </KiFabMenu>,
      ),
    );
    const enabled = screen.getByRole('button', { name: 'Create', disabled: false });
    await fireEvent.press(enabled);
    await fireEvent(modal(), 'show');
    expect(open).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('menuitem', { name: 'Action 0' })).toBeVisible();
  },
);

it.each(['android', 'ios'] as const)(
  '[128 S11] exposes the named menu and independently accessible actions on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const select = jest.fn();
    await renderOverlay(
      <KiFabMenu label="Create" onKiSelect={select}>
        <KiFabMenuItem>New message</KiFabMenuItem>
        <KiFabMenuItem href="/event">New event</KiFabMenuItem>
      </KiFabMenu>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Create', expanded: false }));
    const menu = screen.getByRole('menu', { name: 'Create' });
    expect(menu).toBeVisible();
    expect(screen.getByRole('button', { name: 'Close menu', expanded: true })).toBeVisible();
    const command = screen.getByRole('menuitem', { name: 'New message' });
    const link = screen.getByRole('link', { name: 'New event' });
    expect(within(menu).queryByRole('menuitem', { name: 'New message' })).toBe(
      platform === 'android' ? command : null,
    );
    await fireEvent(command, 'focus');
    await fireEvent(link, 'focus');
    expect(select).not.toHaveBeenCalled();
    await fireEvent(command, 'accessibilityTap');
    expect(select).toHaveBeenCalledWith({ value: 'New message' });
  },
);

it('[128 S1] [128 S2] [128 S4] [128 S6] [128 S7] [128 S16] exposes a bounded, ordered action list and delivers selection once', async () => {
  const select = jest.fn();
  const open = jest.fn();
  const close = jest.fn();
  await renderOverlay(
    <KiFabMenu label="Actions" onKiSelect={select} onKiOpen={open} onKiClose={close}>
      {items}
    </KiFabMenu>,
  );
  await fireEvent(action('Actions'), 'accessibilityTap');
  await fireEvent(modal(), 'show');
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

it('[128 S3] [128 S8] [128 S15] [128 S17] [283 S2] dismissal follows the scrim and accessibility policy on the same mount', async () => {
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
  await fireEvent.press(scrim());
  expect(screen.queryByRole('button', { name: 'Close menu' })).toBeNull();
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
  expect(screen.queryByRole('button', { name: 'Close menu' })).toBeNull();
});

it('[128 S12] [128 S14] [128 S20] [128 S23] changes trigger and action treatments with state and theme', async () => {
  const view = await renderOverlay(<KiFabMenu label="Actions">{items}</KiFabMenu>, {
    tokens: { 'ki-fab-menu-trigger-bg': '#243568', 'ki-fab-primary-bg': '#981267' },
  });
  expect(styles(action('Actions')).backgroundColor).toBe('#243568');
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

it('[128 S10] [128 S25] [128 S26] [128 S27] [128 S28] routes a native link and closes the list', async () => {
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
  expect(screen.queryByRole('button', { name: 'Close menu' })).toBeNull();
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

async function dismissWithQueuedItemPress(close: ReturnType<typeof action>) {
  const item = screen.getByRole('menuitem', { name: 'Report' });
  const release = close.props.onResponderRelease as (event: unknown) => void;
  const queuedClick = item.props.onClick as (event: unknown) => void;
  const touch = {
    persist: jest.fn(),
    currentTarget: { measure: jest.fn() },
    nativeEvent: { pageX: 0, pageY: 0 },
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
  '[128 S1] closes from the fixed $platform $direction modal trigger with scrim=$scrim before a queued item press',
  async ({ platform, direction, scrim: shade }) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const { start, timing } = holdExitAnimation();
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
    await fireEvent(modal(), 'show');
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
    await dismissWithQueuedItemPress(close);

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

it.each(['ltr', 'rtl'] as const)(
  '[128 S1] requests entry focus for each %s opening during an interrupted exit',
  async (direction) => {
    const { timing } = holdExitAnimation();
    const { focus, nativeTag, restore } = mockScreenReaderTarget('Action 0');
    const onKiClose = jest.fn();
    const settings = { direction, motion: true };
    const menu = (open: boolean) => (
      <KiFabMenu open={open} label="Actions" onKiClose={onKiClose}>
        {items}
      </KiFabMenu>
    );
    try {
      const view = await renderOverlay(menu(true), settings);
      await fireEvent(modal(), 'show');
      const nativeModal = modal();
      const close = first(expandedFab());
      expect(focus).not.toHaveBeenCalled();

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
      expect(first(expandedFab())).toBe(close);
      expect(close).toBeVisible();
      expect(onKiClose).not.toHaveBeenCalled();
      expect(focus.mock.calls).toEqual([[nativeTag]]);
      await fireEvent(nativeModal, 'show');
      expect(focus).toHaveBeenCalledTimes(1);
    } finally {
      restore();
    }
  },
);

it('[128 S31] [128 S33] enters the first action before reporting a loaded menu opening', async () => {
  const { focus, nativeTag, restore } = mockScreenReaderTarget('Action 0');
  const onKiOpen = jest.fn(() => {
    expect(focus).toHaveBeenCalledWith(nativeTag);
  });
  const menu = (open: boolean) => (
    <KiFabMenu label="Actions" open={open} onKiOpen={onKiOpen}>
      {items}
    </KiFabMenu>
  );
  try {
    const view = await renderOverlay(menu(false));
    await view.rerender(overlayTheme(menu(true)));
    expect(onKiOpen).not.toHaveBeenCalled();
    await fireEvent(modal(), 'show');
    expect(onKiOpen).toHaveBeenCalledTimes(1);
    await fireEvent(modal(), 'show');
    expect(focus.mock.calls).toEqual([[nativeTag]]);
  } finally {
    restore();
  }
});

it('[128 S7] directs Android focus among actions without activating the destination', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const target = mockScreenReaderTarget('Action 1');
  const select = jest.fn();
  try {
    await renderOverlay(
      <KiFabMenu label="Actions" open onKiSelect={select}>
        {items}
      </KiFabMenu>,
    );
    const first = screen.getByRole('menuitem', { name: 'Action 0' });
    expect(first).toHaveProp('nextFocusDown', target.nativeTag);
    await fireEvent(screen.getByRole('menuitem', { name: 'Action 1' }), 'focus');
    expect(select).not.toHaveBeenCalled();
  } finally {
    target.restore();
  }
});

it('[128 S30] keeps page focus when the menu is initially expanded in a host portal', async () => {
  const portal = jest.fn((content: ReactNode) => content);
  const target = mockScreenReaderTarget('Close menu');
  try {
    await renderOverlay(
      <KiFabMenu label="Actions" open portal={portal}>
        {items}
      </KiFabMenu>,
    );
    expect(portal).toHaveBeenCalled();
    expect(hosts('Modal')).toHaveLength(0);
    expect(screen.getByRole('menuitem', { name: 'Action 0' })).toBeVisible();
    expect(target.focus).not.toHaveBeenCalled();
  } finally {
    target.restore();
  }
});

it('[128 S18] [128 S19] [128 S21] [128 S22] paints the closed and open triggers and the menu actions on hover', async () => {
  await renderOverlay(
    <KiFabMenu label="Create">
      <KiFabMenuItem>New issue</KiFabMenuItem>
      <KiFabMenuItem variant="primary">New comment</KiFabMenuItem>
    </KiFabMenu>,
    {
      tokens: {
        'ki-fab-menu-trigger-hover-bg': '#223344',
        'ki-fab-primary-hover-bg': '#334455',
        'ki-fab-menu-item-hover-bg': '#445566',
        'ki-fab-menu-item-primary-hover-bg': '#556677',
      },
    },
  );
  const closed = action('Create');
  await fireEvent(closed, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(closed).backgroundColor).toBe('#223344');
  await fireEvent.press(closed);
  const expanded = first(expandedFab());
  await fireEvent(expanded, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(expanded).backgroundColor).toBe('#334455');
  const issue = screen.getByRole('menuitem', { name: 'New issue' });
  await fireEvent(issue, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(issue).backgroundColor).toBe('#445566');
  const comment = screen.getByRole('menuitem', { name: 'New comment' });
  await fireEvent(comment, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(comment).backgroundColor).toBe('#556677');
});

it('[128 S5] paints the unavailable opener with disabled colors and no elevation', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const view = await renderOverlay(<KiFabMenu label="Create">{items.slice(0, 2)}</KiFabMenu>);
  const opener = () => screen.getByRole('button', { name: 'Create' });
  const rest = styles(opener()).backgroundColor;
  await view.rerender(overlayTheme(<KiFabMenu label="Create">{items.slice(0, 1)}</KiFabMenu>));
  expect(opener()).toBeDisabled();
  expect(styles(opener()).backgroundColor).not.toBe(rest);
  expect(styles(opener()).backgroundColor).toBe('#ebe7e1');
  const glyph = first(
    opener().queryAll((node) => node.type.startsWith('RNSVGGroup') && node.props.stroke != null),
  );
  expect(svgStrokeColor(glyph)).toBe('#cbc7bfff');
  expect(styles(opener()).boxShadow).toBeUndefined();
  expect(styles(opener()).elevation).toBeUndefined();
});

it('[128 S13] bounds the intrinsic menu list within the available viewport', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const dimensions = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...dimensions, width: 180 });
  await renderOverlay(
    <KiFabMenu open label="Create">
      <KiFabMenuItem>Start a new quarterly report</KiFabMenuItem>
      <KiFabMenuItem>New event</KiFabMenuItem>
    </KiFabMenu>,
  );
  const menu = screen.getByRole('menu', { name: 'Create' });
  expect(styles(menu).maxWidth).toBe(148);
  expect(screen.getByRole('menuitem', { name: 'Start a new quarterly report' })).toBeVisible();
});
