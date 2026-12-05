// @native:ki-fab-menu-item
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
import { material, styles } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests(
  [fabBase, fabMd],
  [fabMenuBase, fabMenuMd],
  [fabMenuItemBase, fabMenuItemMd],
);

it('S2 S7 S11 S16 S19 S22 S23 selects only on activation and reports the item and owning list once', async () => {
  const item = jest.fn();
  const menu = jest.fn();
  await renderOverlay(
    <KiFabMenu label="Create" open onKiSelect={menu}>
      <KiFabMenuItem onKiSelect={item}>New issue</KiFabMenuItem>
      <KiFabMenuItem>New comment</KiFabMenuItem>
    </KiFabMenu>,
  );
  const row = screen.getByRole('menuitem', { name: 'New issue' });
  expect(styles(row).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(row).backgroundColor).toBeDefined();
  await fireEvent(row, 'focus');
  expect(item).not.toHaveBeenCalled();
  await fireEvent.press(row);
  expect(item).toHaveBeenCalledTimes(1);
  expect(menu).toHaveBeenCalledTimes(1);
  expect(menu).toHaveBeenCalledWith({ value: 'New issue' });
});

it('S10 S25 S26 S27 S28 exposes safe themed links', async () => {
  const router = jest.fn();
  const link = () => screen.getByRole('link', { name: 'Archive' });
  const view = await renderOverlay(<KiFabMenuItem href="#archive">Archive</KiFabMenuItem>, {
    onNavigate: router,
  });
  const fill = styles(link()).backgroundColor;
  await fireEvent(link(), 'accessibilityTap');
  expect(router).toHaveBeenCalledWith('#archive');
  await view.rerender(
    overlayTheme(<KiFabMenuItem href="#archive">Archive</KiFabMenuItem>, {
      theme: material,
      scheme: 'dark',
    }),
  );
  expect(styles(link()).backgroundColor).not.toBe(fill);
});

it('S19 S22 uses the hovered link variant before press and restores its paint on leave', async () => {
  await renderOverlay(
    <KiFabMenu label="Create" open>
      <KiFabMenuItem variant="surface" href="/reference">
        Reference
      </KiFabMenuItem>
      <KiFabMenuItem>New issue</KiFabMenuItem>
    </KiFabMenu>,
    {
      tokens: {
        'ki-fab-menu-item-surface-hover-bg': '#224466',
        'ki-fab-menu-item-surface-hover-overlay': '#335577',
      },
    },
  );
  const row = screen.getByRole('link', { name: 'Reference' });
  const rest = styles(row);
  await fireEvent(row, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(row)).toMatchObject({
    backgroundColor: '#224466',
    boxShadow: fabMenuItemBase.select({})['ki-fab-menu-item-hover-shadow'],
  });
  expect(row.queryAll((node) => styles(node).backgroundColor === '#335577').length).toBeGreaterThan(
    0,
  );
  await fireEvent(row, 'pointerLeave', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(row)).toEqual(rest);
});
