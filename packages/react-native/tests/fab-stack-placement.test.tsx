// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { tokens as fabMenuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as fabMenuMd } from '@kimen/react-native/theme/material3/ki-fab-menu';
import { tokens as fabMenuItemBase } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as fabMenuItemMd } from '@kimen/react-native/theme/material3/ki-fab-menu-item';
import { compositeTests } from './composite-support.js';
import { action, styles } from './overlay-support.js';

import { DeviceEventEmitter, Dimensions, Platform } from 'react-native';
import {
  expandedFab,
  first,
  hosts,
  layout,
  measureFabFrames,
  mockScreenReaderTarget,
  presentAndLayoutFabCloser,
} from './overlay-support.js';

const triggerGap = 8;

async function commitFabFrame() {
  await presentAndLayoutFabCloser(44);
  await act(() => {
    jest.runOnlyPendingTimers();
  });
}

const { overlayTheme, renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

it.each(['ltr', 'rtl'] as const)(
  'S13 places the entire stack above the inset FAB inside the measured %s viewport',
  async (direction) => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'android');
    const get = Dimensions.get.bind(Dimensions);
    jest
      .spyOn(Dimensions, 'get')
      .mockImplementation((target) => ({ ...get(target), width: 360, height: 640 }));
    const x = direction === 'rtl' ? 16 : 288;
    const frame: [number, number, number, number] = [x, 536, 56, 56];
    measureFabFrames(
      (callback) => {
        callback(...frame);
      },
      (callback) => {
        callback(0, 0, 360, 640);
      },
    );
    await renderOverlay(
      <KiFabMenu label="Actions" position="fixed" bottomInset={32}>
        <KiFabMenuItem>New report</KiFabMenuItem>
        <KiFabMenuItem>New folder</KiFabMenuItem>
      </KiFabMenu>,
      { direction },
    );
    const trigger = action('Actions');
    expect(Number(styles(trigger).minWidth)).toBeGreaterThanOrEqual(56);
    expect(Number(styles(trigger).minHeight)).toBeGreaterThanOrEqual(56);
    const fixed = first(hosts('View').filter((node) => styles(node).bottom === 48));
    expect(styles(fixed).end).toBe(16);
    await fireEvent.press(trigger);
    await commitFabFrame();
    const panel = screen.getByTestId('kimen-composite-sheet');
    const panelWidth = Number(styles(panel).width);
    const geometry = styles(panel);
    const logicalStart = Number(geometry.start);
    const physicalX = direction === 'rtl' ? 360 - logicalStart - panelWidth : logicalStart;

    const bottom = Number(geometry.top) + Number(geometry.height);
    expect(Number(geometry.top)).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThan(frame[1]);
    expect(physicalX).toBeGreaterThanOrEqual(0);
    expect(physicalX + panelWidth).toBeLessThanOrEqual(360);
    expect(direction === 'rtl' ? physicalX : physicalX + panelWidth).toBe(
      direction === 'rtl' ? x : x + 56,
    );
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S13 clips the measured %s stack above the trigger on a short screen and remeasures changed insets',
  async (direction) => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'android');
    const get = Dimensions.get.bind(Dimensions);
    jest.spyOn(Dimensions, 'get').mockImplementation((target) => ({
      ...get(target),
      width: 256,
      height: 220,
    }));
    const x = direction === 'ltr' ? 184 : 16;
    const frame = (inset: number) => [x, 220 - inset - 16 - 56, 56, 56] as const;
    let provideFrame = (callback: (...bounds: number[]) => void) => {
      callback(...frame(60));
    };
    measureFabFrames(
      (callback) => {
        provideFrame(callback);
      },
      (callback) => {
        callback(0, 0, 256, 220);
      },
    );
    const menu = (inset: number) => (
      <KiFabMenu label="Actions" position="fixed" bottomInset={inset}>
        <KiFabMenuItem>New report</KiFabMenuItem>
        <KiFabMenuItem>New folder</KiFabMenuItem>
        <KiFabMenuItem>New tab</KiFabMenuItem>
      </KiFabMenu>
    );
    const view = await renderOverlay(menu(60), { direction });
    const fixed = (inset: number) =>
      first(hosts('View').filter((node) => styles(node).bottom === inset + 16));
    const panel = () => screen.getByTestId('kimen-composite-sheet');
    const assertBounds = (inset: number) => {
      const [, triggerTop, triggerWidth] = frame(inset);
      const above = triggerTop - triggerGap;
      expect(styles(panel()).maxHeight).toBe(above);
      const panelWidth = Number(styles(panel()).width);
      const { start, top } = styles(panel());
      const panelTop = Number(top);
      const panelX = direction === 'rtl' ? 256 - Number(start) - panelWidth : Number(start);
      expect(panelTop).toBeGreaterThanOrEqual(0);
      expect(panelTop + above).toBeLessThan(triggerTop);
      expect(panelX).toBeGreaterThanOrEqual(0);
      expect(panelX + panelWidth).toBeLessThanOrEqual(256);
      expect(direction === 'ltr' ? panelX + panelWidth : panelX).toBe(
        direction === 'ltr'
          ? Math.max(panelWidth, x + triggerWidth)
          : Math.min(x, 256 - panelWidth),
      );
    };
    await fireEvent.press(action('Actions'));
    await commitFabFrame();
    assertBounds(60);

    provideFrame = (callback) => {
      callback(...frame(24));
    };
    await view.rerender(overlayTheme(menu(24), { direction }));
    await commitFabFrame();
    assertBounds(24);
    let finishMeasure: ((...bounds: number[]) => void) | undefined;
    provideFrame = (callback) => {
      finishMeasure = callback;
    };
    await view.rerender(overlayTheme(menu(72), { direction }));
    const fallback = first(expandedFab());
    expect(styles(fallback.parent ?? fallback).top).toBe(frame(72)[1]);
    expect(styles(panel()).maxHeight).toBe(frame(72)[1] - triggerGap);
    await act(() => {
      expect(finishMeasure).toBeDefined();
      finishMeasure?.(...frame(72));
    });
    await commitFabFrame();
    assertBounds(72);

    provideFrame = (callback) => {
      callback(x, frame(72)[1] - 8, 56, 56);
    };
    await fireEvent(fixed(72), 'layout', layout(56, 56));
    const close = first(expandedFab());
    const fallbackTop = 220 - 72 - 56;
    expect(styles(close.parent ?? close).top).toBe(fallbackTop);
    expect(styles(panel()).maxHeight).toBe(fallbackTop - triggerGap);
    await fireEvent(fixed(72), 'layout', layout(56, 56));
    expect(styles(close.parent ?? close).top).toBe(fallbackTop);
    const scroll = first(hosts('RCTScrollView'));
    expect(scroll).toBeOnTheScreen();
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S13 keeps the measured %s trigger and stack aligned after a native window resize',
  async (direction) => {
    jest.useFakeTimers();
    const originalWindow = Dimensions.get('window');
    const originalScreen = Dimensions.get('screen');
    const changeWindow = (width: number, height: number) => {
      DeviceEventEmitter.emit('didUpdateDimensions', {
        window: { ...originalWindow, width, height },
        screen: { ...originalScreen, width, height },
      });
    };
    changeWindow(256, 220);
    let windowWidth = 256;
    let windowHeight = 220;
    const triggerAt = (width: number, height: number) =>
      [direction === 'ltr' ? width - 72 : 16, height - 144, 56, 56] as const;
    const measure = measureFabFrames(
      (callback) => {
        callback(...triggerAt(windowWidth, windowHeight));
      },
      (callback) => {
        callback(0, 0, windowWidth, windowHeight);
      },
    );
    try {
      await renderOverlay(
        <KiFabMenu label="Actions" position="fixed" bottomInset={72}>
          <KiFabMenuItem>Report</KiFabMenuItem>
          <KiFabMenuItem>Folder</KiFabMenuItem>
        </KiFabMenu>,
        { direction },
      );
      await fireEvent.press(action('Actions'));
      await commitFabFrame();
      measure.mockClear();
      windowWidth = 310;
      windowHeight = 260;
      const frame = triggerAt(windowWidth, windowHeight);
      await act(() => {
        changeWindow(windowWidth, windowHeight);
      });
      expect(measure.mock.contexts).toHaveLength(3);
      await commitFabFrame();
      const panel = screen.getByTestId('kimen-composite-sheet');
      const panelHeight = Number(styles(panel).maxHeight);
      const panelBottom = Number(styles(panel).top) + panelHeight;
      expect(panelBottom).toBeGreaterThanOrEqual(panelHeight);
      expect(frame[1] - panelBottom).toBe(triggerGap);
      const close = first(expandedFab());
      const closeBounds = styles(close.parent ?? close);
      const physicalX =
        direction === 'ltr'
          ? Number(closeBounds.start)
          : windowWidth - Number(closeBounds.start) - frame[2];
      expect(closeBounds).toMatchObject({ top: frame[1], width: frame[2], height: frame[3] });
      expect(physicalX).toBe(frame[0]);
    } finally {
      await act(() => {
        DeviceEventEmitter.emit('didUpdateDimensions', {
          window: originalWindow,
          screen: originalScreen,
        });
      });
    }
  },
);

it('S13 uses a 24 dp trigger clearance independently of the action spacing', async () => {
  jest.useFakeTimers();
  const get = Dimensions.get.bind(Dimensions);
  jest
    .spyOn(Dimensions, 'get')
    .mockImplementation((target) => ({ ...get(target), width: 320, height: 480 }));
  measureFabFrames(
    (callback) => {
      callback(248, 400, 56, 56);
    },
    (callback) => {
      callback(0, 0, 320, 480);
    },
  );
  await renderOverlay(
    <KiFabMenu label="Actions">
      <KiFabMenuItem>Report</KiFabMenuItem>
      <KiFabMenuItem>Folder</KiFabMenuItem>
    </KiFabMenu>,
    { tokens: { 'ki-fab-menu-trigger-gap': 24, 'ki-fab-menu-gap': 6 } },
  );
  await fireEvent.press(action('Actions'));
  await commitFabFrame();
  const panel = screen.getByTestId('kimen-composite-sheet');
  const panelBottom = Number(styles(panel).top) + Number(styles(panel).height);
  expect(400 - panelBottom).toBe(24);
  expect(panel.queryAll((node) => styles(node).gap === 6)).toHaveLength(1);
});

it.each(['ltr', 'rtl'] as const)(
  'S1 S13 keeps the mounted %s FAB in bounds while the current resize is measured',
  async (direction) => {
    jest.useFakeTimers();
    const originalWindow = Dimensions.get('window');
    const originalScreen = Dimensions.get('screen');
    const resize = (width: number) => {
      DeviceEventEmitter.emit('didUpdateDimensions', {
        window: { ...originalWindow, width, height: 480 },
        screen: { ...originalScreen, width, height: 480 },
      });
    };
    resize(320);
    const pending: ((...bounds: number[]) => void)[] = [];
    let delay = false;
    measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      (callback) => {
        if (delay) pending.push(callback);
        else callback(0, 0, 320, 480);
      },
    );
    const { focus, restore } = mockScreenReaderTarget('Close menu');
    try {
      await renderOverlay(
        <KiFabMenu open label="Actions">
          <KiFabMenuItem>Report</KiFabMenuItem>
          <KiFabMenuItem>Folder</KiFabMenuItem>
        </KiFabMenu>,
        { direction },
      );
      await commitFabFrame();
      const close = first(expandedFab());
      const position = () => styles(close.parent ?? close);
      expect(close).toBeVisible();
      expect(position().start).toBe(248);
      expect(focus).toHaveBeenCalledTimes(1);

      delay = true;
      await act(() => {
        resize(160);
      });
      const previous = first(pending);
      await act(() => {
        resize(100);
      });
      const current = pending.at(-1);
      expect(current).toBeDefined();
      expect(current).not.toBe(previous);
      await act(() => {
        jest.runOnlyPendingTimers();
      });
      expect(first(expandedFab())).toBe(close);
      expect(close).toBeVisible();
      expect(position()).toMatchObject({ start: 28, width: 56 });

      await act(() => {
        previous(0, 0, 160, 480);
      });
      await act(() => {
        jest.runOnlyPendingTimers();
      });
      expect(close).toBeVisible();
      expect(position()).toMatchObject({ start: 28, width: 56 });
      await act(() => {
        current?.(0, 0, 100, 480);
      });
      await act(() => {
        jest.runOnlyPendingTimers();
      });
      expect(close).toBeVisible();
      expect(position()).toMatchObject({ start: 28, width: 56 });
      expect(focus).toHaveBeenCalledTimes(1);
    } finally {
      restore();
      await act(() => {
        DeviceEventEmitter.emit('didUpdateDimensions', {
          window: originalWindow,
          screen: originalScreen,
        });
      });
    }
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S13 positions the %s panel at its rendered width on the first frame after an inset reset',
  async (direction) => {
    jest.useFakeTimers();
    const get = Dimensions.get.bind(Dimensions);
    jest.spyOn(Dimensions, 'get').mockImplementation((target) => ({
      ...get(target),
      width: 320,
      height: 480,
    }));
    const opener = [direction === 'ltr' ? 248 : 16, 360, 56, 56] as const;
    let delay = false;
    let finishMeasure: ((...bounds: number[]) => void) | undefined;
    measureFabFrames(
      (callback) => {
        if (delay) finishMeasure = callback;
        else callback(...opener);
      },
      (callback) => {
        callback(0, 0, 320, 480);
      },
    );
    const actions = [
      <KiFabMenuItem key="report">Report</KiFabMenuItem>,
      <KiFabMenuItem key="folder">Folder</KiFabMenuItem>,
    ];
    const menu = (inset: number) => (
      <KiFabMenu open bottomInset={inset} label="Actions">
        {actions}
      </KiFabMenu>
    );
    const theme = { direction, tokens: { 'ki-anchored-surface-max-width': 160 } };
    const view = await renderOverlay(menu(100), theme);
    await commitFabFrame();
    const panel = screen.getByTestId('kimen-composite-sheet');
    expect(panel).toBeVisible();
    expect(styles(panel)).toMatchObject({ width: 160, start: 144 });

    delay = true;
    await view.rerender(overlayTheme(menu(0), theme));
    expect(panel).toBeVisible();
    expect(styles(panel)).toMatchObject({ width: 160, start: 144 });
    await act(() => {
      expect(finishMeasure).toBeDefined();
      finishMeasure?.(...opener);
    });
    await commitFabFrame();

    expect(panel).toBeVisible();
    expect(styles(panel)).toMatchObject({ width: 160, start: 144 });
    const { start, width } = styles(panel);
    const left = direction === 'ltr' ? Number(start) : 320 - Number(start) - Number(width);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left + Number(width)).toBeLessThanOrEqual(320);
  },
);

function resizeFabWindow(width: number, height: number) {
  DeviceEventEmitter.emit('didUpdateDimensions', {
    window: { ...Dimensions.get('window'), width, height },
    screen: { ...Dimensions.get('screen'), width, height },
  });
}

const asyncLayoutActions = [
  <KiFabMenuItem key="report">Report</KiFabMenuItem>,
  <KiFabMenuItem key="folder">Folder</KiFabMenuItem>,
];

it.each(['ltr', 'rtl'] as const)(
  'S1 retains the focused %s close control while the window and inset grow',
  async (direction) => {
    jest.useFakeTimers();
    const { width, height } = Dimensions.get('window');
    await act(() => {
      resizeFabWindow(320, 220);
    });
    let delay = false;
    let pending: ((...bounds: number[]) => void) | undefined;
    measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      (callback) => {
        if (delay) pending = callback;
        else callback(0, 0, 320, 220);
      },
    );
    const menu = (inset: number) => (
      <KiFabMenu open bottomInset={inset} label="Actions">
        {asyncLayoutActions}
      </KiFabMenu>
    );
    const { focus, restore } = mockScreenReaderTarget('Close menu');
    try {
      const view = await renderOverlay(menu(0), { direction });
      await commitFabFrame();
      const close = first(expandedFab());
      expect(close).toBeVisible();
      expect(focus).toHaveBeenCalledTimes(1);

      delay = true;
      await act(() => {
        resizeFabWindow(320, 480);
      });
      await view.rerender(overlayTheme(menu(240), { direction }));
      await act(() => {
        jest.runOnlyPendingTimers();
      });

      expect(first(expandedFab())).toBe(close);
      expect(close).toBeVisible();
      expect(close).toHaveAccessibleName('Close menu');
      expect(styles(close.parent ?? close)).toMatchObject({ top: 184, height: 56 });
      expect(pending).toBeDefined();
      await act(() => {
        pending?.(0, 0, 320, 220);
      });
      const panel = styles(screen.getByTestId('kimen-composite-sheet'));
      const { top } = styles(close.parent ?? close);
      expect(Number(panel.top) + Number(panel.height)).toBeLessThanOrEqual(Number(top));
      expect(Number(top) + 56).toBeLessThanOrEqual(240);
      expect(first(expandedFab())).toBe(close);
      expect(focus).toHaveBeenCalledTimes(1);
    } finally {
      restore();
      await act(() => {
        resizeFabWindow(width, height);
      });
    }
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S1 S13 clamps the %s close control when a fresh resize request reads the old layout',
  async (direction) => {
    jest.useFakeTimers();
    const { width, height } = Dimensions.get('window');
    await act(() => {
      resizeFabWindow(320, 480);
    });
    let delay = false;
    let pending: ((...bounds: number[]) => void) | undefined;
    measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      (callback) => {
        if (delay) pending = callback;
        else callback(0, 0, 320, 480);
      },
    );
    try {
      await renderOverlay(
        <KiFabMenu open label="Actions">
          {asyncLayoutActions}
        </KiFabMenu>,
        { direction },
      );
      await commitFabFrame();
      const close = first(expandedFab());
      expect(styles(close.parent ?? close).start).toBe(248);

      delay = true;
      await act(() => {
        resizeFabWindow(100, 480);
      });
      expect(pending).toBeDefined();
      await act(() => {
        pending?.(0, 0, 320, 480);
      });
      await act(() => {
        jest.runOnlyPendingTimers();
      });

      const { start, width: targetWidth } = styles(close.parent ?? close);
      const left = direction === 'rtl' ? 100 - Number(start) - Number(targetWidth) : Number(start);
      expect(close).toBeVisible();
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + Number(targetWidth)).toBeLessThanOrEqual(100);
      expect(start).toBe(28);
    } finally {
      await act(() => {
        resizeFabWindow(width, height);
      });
    }
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S13 ignores a queued narrow panel layout after the %s viewport grows',
  async (direction) => {
    jest.useFakeTimers();
    const { width, height } = Dimensions.get('window');
    await act(() => {
      resizeFabWindow(100, 480);
    });
    let viewportWidth = 100;
    measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      (callback) => {
        callback(0, 0, viewportWidth, 480);
      },
    );
    try {
      await renderOverlay(
        <KiFabMenu open label="Actions">
          {asyncLayoutActions}
        </KiFabMenu>,
        {
          direction,
          tokens: { 'ki-anchored-surface-max-width': 160 },
        },
      );
      await commitFabFrame();
      const panel = screen.getByTestId('kimen-composite-sheet');
      await act(() => {
        (panel.props.onLayout as ((event: ReturnType<typeof layout>) => void) | undefined)?.(
          layout(100, 120),
        );
      });
      viewportWidth = 320;
      await act(() => {
        resizeFabWindow(320, 480);
      });
      const queuedLayout = panel.props.onLayout as
        | ((event: ReturnType<typeof layout>) => void)
        | undefined;
      await act(() => {
        queuedLayout?.(layout(100, 120));
      });
      await act(() => {
        jest.runOnlyPendingTimers();
      });

      const { start, width: panelWidth } = styles(panel);
      const renderedWidth = Number(panelWidth ?? 160);
      const left = direction === 'rtl' ? 320 - Number(start) - renderedWidth : Number(start);
      expect(panel).toBeVisible();
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + renderedWidth).toBeLessThanOrEqual(320);
      expect(styles(panel)).toMatchObject({ width: 160, start: 144 });
    } finally {
      await act(() => {
        resizeFabWindow(width, height);
      });
    }
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S13 keeps the enlarged %s scrollport when its current request returns the old size',
  async (direction) => {
    jest.useFakeTimers();
    const { width, height } = Dimensions.get('window');
    await act(() => {
      resizeFabWindow(320, 100);
    });
    const staleLayout: Parameters<typeof measureFabFrames>[0] = (callback) => {
      callback(0, 0, 320, 100);
    };
    const measure = measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      staleLayout,
      'Actions',
      staleLayout,
    );
    try {
      await renderOverlay(
        <KiFabMenu open label="Actions">
          {asyncLayoutActions}
        </KiFabMenu>,
        { direction, tokens: { 'ki-fab-menu-item-height': 62 } },
      );
      await presentAndLayoutFabCloser(62);
      await act(() => {
        jest.runOnlyPendingTimers();
      });

      measure.mockClear();
      await act(() => {
        resizeFabWindow(320, 480);
      });
      expect(measure).toHaveBeenCalled();
      await act(() => {
        jest.runOnlyPendingTimers();
      });

      const port = first(hosts('RCTScrollView'));
      const { maxHeight } = styles(port);
      const { paddingVertical } = styles({ props: { style: port.props.contentContainerStyle } });
      const row = screen.getByRole('menuitem', { name: 'Report' });
      expect(Number(paddingVertical) + Number(styles(row).minHeight)).toBeLessThanOrEqual(
        Number(maxHeight),
      );
      expect(maxHeight).toBe(416);
    } finally {
      await act(() => {
        resizeFabWindow(width, height);
      });
    }
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S1 S13 clamps the %s close control and panel inside the inset safe area',
  async (direction) => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'ios');
    const get = Dimensions.get.bind(Dimensions);
    jest
      .spyOn(Dimensions, 'get')
      .mockImplementation((target) => ({ ...get(target), width: 320, height: 480 }));
    const safeTop = 24;
    const safeHeight = 422;
    measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      (callback) => {
        callback(0, safeTop, 320, safeHeight);
      },
    );
    await renderOverlay(
      <KiFabMenu open label="Actions">
        {asyncLayoutActions}
      </KiFabMenu>,
      { direction },
    );
    await commitFabFrame();

    const close = first(expandedFab());
    expect(close).toBeVisible();
    const closeBounds = styles(close.parent ?? close);
    const closeTop = safeTop + Number(closeBounds.top);
    expect(closeTop + Number(closeBounds.height)).toBe(safeTop + safeHeight);

    const panel = styles(screen.getByTestId('kimen-composite-sheet'));
    const panelTop = safeTop + Number(panel.top);
    expect(panelTop).toBeGreaterThanOrEqual(safeTop);
    expect(panelTop + Number(panel.height)).toBe(closeTop - triggerGap);
  },
);

it.each(['ltr', 'rtl'] as const)(
  'S1 S13 clamps the %s stack when the modal layout shrinks before window dimensions',
  async (direction) => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { width, height } = Dimensions.get('window');
    await act(() => {
      resizeFabWindow(320, 480);
    });
    const safeTop = 24;
    let modalHeight = 480;
    let safeHeight = 422;
    const measureChild = jest.fn<Parameters<typeof measureFabFrames>[0]>((callback) => {
      callback(0, safeTop, 320, safeHeight);
    });
    measureFabFrames(
      (callback) => {
        callback(0, 0, 0, 0);
      },
      measureChild,
      'Actions',
      (callback) => {
        callback(0, 0, 320, modalHeight);
      },
    );
    try {
      await renderOverlay(
        <KiFabMenu open label="Actions">
          {asyncLayoutActions}
        </KiFabMenu>,
        { direction },
      );
      await commitFabFrame();
      const close = first(expandedFab());
      const closeBottom = () => {
        const { top, height } = styles(close.parent ?? close);
        return safeTop + Number(top) + Number(height);
      };
      expect(closeBottom()).toBe(446);
      const panel = screen.getByTestId('kimen-composite-sheet');
      const safeArea = panel.parent ?? panel;

      modalHeight = 420;
      safeHeight = 362;
      measureChild.mockClear();
      await fireEvent(safeArea, 'layout', {
        nativeEvent: { layout: { x: 0, y: safeTop, width: 320, height: safeHeight } },
      });

      expect(Dimensions.get('window').height).toBe(480);
      expect(first(expandedFab())).toBe(close);
      expect(close).toBeVisible();
      expect(closeBottom()).toBeLessThanOrEqual(386);
      const { top, height: panelHeight } = styles(panel);
      expect(Number(top)).toBeGreaterThanOrEqual(0);
      expect(safeTop + Number(top) + Number(panelHeight)).toBeLessThan(
        closeBottom() - Number(styles(close.parent ?? close).height),
      );
      expect(measureChild).not.toHaveBeenCalled();

      await act(() => {
        resizeFabWindow(320, 420);
        jest.runOnlyPendingTimers();
      });
      expect(closeBottom()).toBeLessThanOrEqual(386);
    } finally {
      await act(() => {
        resizeFabWindow(width, height);
      });
    }
  },
);
