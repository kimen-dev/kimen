// @native:ki-fab-menu
// @native:ki-fab-menu-item
// @spec:128-ki-fab-menu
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
import { action, first, hosts, styles } from './overlay-support.js';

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

    const nativeClick = async (control: ReturnType<typeof action>, callback: typeof open) => {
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
      expect(callback).toHaveBeenCalledTimes(1);
    };

    await nativeClick(action('Actions'), open);
    await nativeClick(screen.getByRole('menuitem', { name: 'Report' }), itemSelect);
    expect(select).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith({ value: 'Report' });
  },
);

it('S24 the installed Pressability emits activation alone for a non-pointer click', () => {
  const Pressability = jest.requireActual<{
    default: new (config: {
      onPress: () => void;
      onPressIn: () => void;
      onPressOut: () => void;
    }) => { getEventHandlers: () => Record<string, (event: unknown) => void> };
  }>('react-native/Libraries/Pressability/Pressability').default;
  const onPress = jest.fn();
  const onPressIn = jest.fn();
  const onPressOut = jest.fn();
  const events = new Pressability({ onPress, onPressIn, onPressOut }).getEventHandlers();
  const target = {};
  expect(events.onKeyDown).toBeUndefined();
  expect(events.onKeyUp).toBeUndefined();
  expect(events.onClick).toBeDefined();
  events.onClick?.({ currentTarget: target, target, nativeEvent: {} });
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(onPressIn).not.toHaveBeenCalled();
  expect(onPressOut).not.toHaveBeenCalled();
});
