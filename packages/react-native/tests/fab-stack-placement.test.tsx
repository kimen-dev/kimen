// @native:ki-fab-menu
// @spec:128-ki-fab-menu
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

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

import { Dimensions, Platform } from 'react-native';
import { first, hosts, layout, measureFrames } from './overlay-support.js';

const { renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

it.each(['ltr', 'rtl'] as const)(
  'S13 places the entire stack above the inset FAB inside the measured %s viewport',
  async (direction) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const get = Dimensions.get.bind(Dimensions);
    jest
      .spyOn(Dimensions, 'get')
      .mockImplementation((target) => ({ ...get(target), width: 360, height: 640 }));
    const x = direction === 'rtl' ? 16 : 288;
    const frame: [number, number, number, number] = [x, 536, 56, 56];
    const measure = measureFrames();
    measure.mockImplementation((callback) => {
      callback(0, 0, 360, 640);
    });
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
    measure.mockImplementationOnce((callback) => {
      callback(...frame);
    });

    await fireEvent.press(trigger);
    const panel = screen.getByTestId('kimen-composite-sheet');
    await fireEvent(panel, 'layout', layout(160, 150));
    const geometry = styles(panel);
    const logicalStart = Number(geometry.start);
    const physicalX = direction === 'rtl' ? 360 - logicalStart - 160 : logicalStart;

    expect(Number(geometry.top)).toBeGreaterThanOrEqual(0);
    expect(Number(geometry.top) + 150).toBeLessThan(frame[1]);
    expect(physicalX).toBeGreaterThanOrEqual(0);
    expect(physicalX + 160).toBeLessThanOrEqual(360);
    expect(direction === 'rtl' ? physicalX : physicalX + 160).toBe(
      direction === 'rtl' ? x : x + 56,
    );
  },
);
