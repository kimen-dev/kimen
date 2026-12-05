import type { KiMenuProps } from './generated/ki-menu.js';
import { resolveKiMenuProps } from './generated/ki-menu.js';
import { markGroupedAnchor } from './grouped-anchor.js';
import { GroupedOverlayTrigger } from './grouped-overlay-trigger.js';
import { useMenuView } from './menu-view.js';

export type { KiMenuProps, KiMenuSelectDetail } from './generated/ki-menu.js';

export function KiMenu(props: KiMenuProps) {
  return useMenuView(resolveKiMenuProps(props), GroupedOverlayTrigger);
}

markGroupedAnchor(KiMenu, 'anchor');
