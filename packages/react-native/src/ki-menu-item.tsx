import { canonicalGenUiViews } from './genui-registry.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { resolveKiMenuItemProps } from './generated/ki-menu-item.js';
import { resolveAccessibleName } from './inline-label.js';
import { useMenuItem } from './menu-item-control.js';
import { menuItemType } from './menu-item-type.js';

export type { KiMenuItemProps } from './generated/ki-menu-item.js';

export function KiMenuItem(props: KiMenuItemProps) {
  const options = resolveKiMenuItemProps(props);
  const name = resolveAccessibleName(options) ?? '';
  return useMenuItem(options, name);
}

(KiMenuItem as unknown as Record<symbol, boolean>)[menuItemType] = true;
canonicalGenUiViews.set(KiMenuItem, 'ki-menu-item');
