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
import { action, material, styles } from './overlay-support.js';

const { renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

it.each(['onmars', 'material3'] as const)(
  'S18 S19 S21 S22 S24 keeps a separate held indicator while the %s trigger and item are focused',
  async (brand) => {
    jest.useFakeTimers();
    const customization = {
      'ki-fab-primary-active-overlay': '#144f46',
      'ki-fab-menu-item-primary-active-overlay': '#144f46',
    };
    const options =
      brand === 'material3'
        ? { theme: material, tokens: customization }
        : { tokens: customization };
    await renderOverlay(
      <KiFabMenu label="Actions" variant="primary">
        <KiFabMenuItem variant="primary">Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      options,
    );

    const press = async (control: ReturnType<typeof action>) => {
      await fireEvent(control, 'focus');
      const before = control.queryAll(
        (node) => node.type === 'View' && Number(styles(node).borderWidth) > 0,
      ).length;
      await fireEvent(control, 'responderGrant', {
        persist: jest.fn(),
        currentTarget: { measure: jest.fn() },
        nativeEvent: {},
      });
      const layers = control.queryAll((node) => node.type === 'View');
      expect(layers.some((node) => styles(node).backgroundColor === '#144f46')).toBe(true);
      expect(layers.filter((node) => Number(styles(node).borderWidth) > 0).length).toBeGreaterThan(
        before,
      );
      await fireEvent(control, 'responderTerminate', { persist: jest.fn(), nativeEvent: {} });
      await act(() => jest.runOnlyPendingTimersAsync());
    };

    await press(action('Actions'));
    await fireEvent.press(action('Actions'));
    await press(screen.getByRole('menuitem', { name: 'Report' }));
  },
);
