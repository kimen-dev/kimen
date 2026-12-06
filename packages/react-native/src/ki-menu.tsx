import type { KiMenuProps } from './generated/ki-menu.js';
import { resolveKiMenuProps } from './generated/ki-menu.js';
import { markGroupedAnchor } from './grouped-anchor.js';
import { GroupedOverlayTrigger } from './grouped-overlay-trigger.js';
import { useMenuView } from './menu-view.js';
import { useNamedOverlayTrigger } from './overlay-trigger-name.js';

export type { KiMenuProps, KiMenuSelectDetail } from './generated/ki-menu.js';

export function KiMenu(props: KiMenuProps) {
  const resolved = resolveKiMenuProps(props);
  const { node: anchor, name } = useNamedOverlayTrigger(resolved.anchor);
  return useMenuView({ ...resolved, anchor }, GroupedOverlayTrigger, name);
}

markGroupedAnchor(KiMenu, 'anchor');
