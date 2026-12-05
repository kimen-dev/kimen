// @native:ki-fab-menu
// @native:ki-fab-menu-item
// @spec:128-ki-fab-menu
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { tokens as fabBase } from '@kimen/react-native/theme/onmars/ki-fab';
import { tokens as fabMd } from '@kimen/react-native/theme/material3/ki-fab';
import { tokens as fabMenuBase } from '@kimen/react-native/theme/onmars/ki-fab-menu';
import { tokens as fabMenuMd } from '@kimen/react-native/theme/material3/ki-fab-menu';
import { tokens as fabMenuItemBase } from '@kimen/react-native/theme/onmars/ki-fab-menu-item';
import { tokens as fabMenuItemMd } from '@kimen/react-native/theme/material3/ki-fab-menu-item';
import { compositeTests } from './composite-support.js';
import { action, first, hosts, modal, styles } from './overlay-support.js';

const { renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

it.each(['android', 'ios'] as const)(
  'S24 confirms that a native non-pointer click selects once with focus feedback on %s',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const open = jest.fn();
    const select = jest.fn();
    const itemSelect = jest.fn();
    const layer = '#621777';
    await renderOverlay(
      <KiFabMenu label="Actions" onKiOpen={open} onKiSelect={select}>
        <KiFabMenuItem onKiSelect={itemSelect}>Report</KiFabMenuItem>
        <KiFabMenuItem>Folder</KiFabMenuItem>
      </KiFabMenu>,
      {
        tokens: {
          'ki-fab-menu-trigger-active-overlay': layer,
          'ki-fab-menu-item-active-overlay': layer,
        },
      },
    );

    const nativeClick = async (control: ReturnType<typeof action>, callback?: typeof open) => {
      const host = first(
        hosts('View').filter(
          ({ props }) =>
            props.accessibilityLabel === control.props.accessibilityLabel &&
            typeof props.onClick === 'function',
        ),
      );
      const strokes = () =>
        host.queryAll(
          (node) =>
            node.type === 'View' &&
            node.props.pointerEvents === 'none' &&
            styles(node).borderColor !== undefined,
        );
      const held = () => host.queryAll((node) => styles(node).backgroundColor === layer).length;
      await fireEvent(host, 'focus');
      expect(strokes()).toHaveLength(2);
      expect(held()).toBe(0);
      const nativePress = host.props.onClick as (event: unknown) => void;
      await act(() => {
        nativePress({ currentTarget: host, target: host, nativeEvent: {} });
        expect(strokes()).toHaveLength(2);
        expect(held()).toBe(0);
      });
      if (callback) expect(callback).toHaveBeenCalledTimes(1);
    };

    await nativeClick(action('Actions'));
    expect(open).not.toHaveBeenCalled();
    await fireEvent(modal(), 'show');
    expect(open).toHaveBeenCalledTimes(1);
    await nativeClick(screen.getByRole('menuitem', { name: 'Report' }), itemSelect);
    expect(select).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith({ value: 'Report' });
  },
);

it('S24 records the native click path as adapted for the trigger and the command', () => {
  const spec = readFileSync(
    join(__dirname, '../../../specs/283-react-native-overlay-composites/spec.md'),
    'utf8',
  );
  expect(
    spec.match(
      /^\| S24 \| Adapted \| RN 0\.88 hardware Space and Enter .+ focus ring and action result .+\|$/gm,
    ) ?? [],
  ).toHaveLength(2);
});
