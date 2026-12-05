import { lazy, useState } from 'react';
import type { Key } from 'react';

import { DeferredCompositeSheet } from './deferred-composite-sheet.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { useMenuSurface } from './menu-surface-state.js';
import type { MenuSurfaceProps } from './menu-surface-state.js';

export interface SimpleMenuAction
  extends Pick<KiMenuItemProps, 'checked' | 'disabled' | 'onClick' | 'tone' | 'type'> {
  key?: Key;
  value: string;
  label: string;
}

interface SimpleActionMenuProps
  extends Pick<MenuSurfaceProps, 'anchor' | 'closeLabel' | 'label' | 'placement' | 'onSelect'> {
  actions: readonly SimpleMenuAction[];
}

const MenuRows = lazy(async () => ({
  default: (await import('./simple-menu-rows.js')).SimpleMenuRows,
}));

/** Native command menus can share the sheet and item without an option model. */
export function SimpleActionMenu({ actions, ...surface }: SimpleActionMenuProps) {
  const [open, setOpen] = useState(false);
  const first = actions.findIndex(({ disabled }) => !disabled);
  return useMenuSurface(
    {
      ...surface,
      open,
      setOpen,
      firstAction: first !== -1,
      loading: actions.map(({ label }) => label),
      children: (entry) => <MenuRows actions={actions} first={first} entry={entry} />,
    },
    DeferredCompositeSheet,
  );
}
