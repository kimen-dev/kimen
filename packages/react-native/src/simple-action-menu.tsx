import { useState } from 'react';

import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { NamedMenuItem } from './menu-item-control.js';
import { MenuEntry } from './menu-selection.js';
import { MenuSurface } from './menu-surface.js';
import type { MenuSurfaceProps } from './menu-surface.js';

export interface SimpleMenuAction extends Pick<KiMenuItemProps, 'disabled' | 'tone'> {
  value: string;
  label: string;
}

interface SimpleActionMenuProps
  extends Pick<MenuSurfaceProps, 'anchor' | 'closeLabel' | 'placement' | 'onSelect'> {
  actions: readonly SimpleMenuAction[];
}

/** Native command menus can share the sheet and item without an option model. */
export function SimpleActionMenu({ actions, ...surface }: SimpleActionMenuProps) {
  const [open, setOpen] = useState(false);
  const first = actions.findIndex(({ disabled }) => !disabled);
  return (
    <MenuSurface {...surface} open={open} setOpen={setOpen} firstAction={first !== -1}>
      {(entry) =>
        actions.map(({ value, label, ...item }, index) => (
          <MenuEntry.Provider key={value} value={index === first ? entry : undefined}>
            <NamedMenuItem value={value} {...item}>
              {label}
            </NamedMenuItem>
          </MenuEntry.Provider>
        ))
      }
    </MenuSurface>
  );
}
