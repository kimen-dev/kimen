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
    await fireEvent(panel, 'layout', layout(panelWidth, 150));
    const geometry = styles(panel);
    const logicalStart = Number(geometry.start);
    const physicalX = direction === 'rtl' ? 360 - logicalStart - panelWidth : logicalStart;

    const bottom = 640 - Number(geometry.bottom);
    expect(bottom - 150).toBeGreaterThanOrEqual(0);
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
    const assertBounds = async (inset: number) => {
      const [, triggerTop, triggerWidth] = frame(inset);
      const above = triggerTop - triggerGap;
      expect(styles(panel()).maxHeight).toBe(above);
      const panelWidth = Number(styles(panel()).width);
      await fireEvent(panel(), 'layout', layout(panelWidth, above));
      const { bottom, start, top } = styles(panel());
      const panelTop = bottom === undefined ? Number(top) : 220 - Number(bottom) - above;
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
    await assertBounds(60);

    provideFrame = (callback) => {
      callback(...frame(24));
    };
    await view.rerender(overlayTheme(menu(24), { direction }));
    await commitFabFrame();
    await assertBounds(24);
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
    await assertBounds(72);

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
      expect(measure.mock.contexts).toHaveLength(2);
      await commitFabFrame();
      const panel = screen.getByTestId('kimen-composite-sheet');
      const panelHeight = Number(styles(panel).maxHeight);
      await fireEvent(panel, 'layout', layout(Number(styles(panel).width), panelHeight));
      const panelBottom = windowHeight - Number(styles(panel).bottom);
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
  await fireEvent(panel, 'layout', layout(160, 150));
  const panelBottom = 480 - Number(styles(panel).bottom);
  expect(400 - panelBottom).toBe(24);
  expect(panel.queryAll((node) => styles(node).gap === 6)).toHaveLength(1);
});

it.each(['ltr', 'rtl'] as const)(
  'S1 S13 keeps the mounted %s FAB hidden until the current resize is measured',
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
      expect(close).not.toBeVisible();

      await act(() => {
        previous(0, 0, 160, 480);
      });
      await act(() => {
        jest.runOnlyPendingTimers();
      });
      expect(close).not.toBeVisible();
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
    await fireEvent(panel, 'layout', layout(104, 120));
    expect(panel).toBeVisible();
    expect(styles(panel).start).toBe(200);

    delay = true;
    await view.rerender(overlayTheme(menu(0), theme));
    const pendingStart = styles(panel).start;
    expect(panel).not.toBeVisible();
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
    expect(pendingStart).toBeUndefined();
    await fireEvent(panel, 'layout', layout(160, 120));
    expect(styles(panel).start).toBe(144);
  },
);
