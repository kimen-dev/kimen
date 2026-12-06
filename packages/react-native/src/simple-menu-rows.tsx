import { KiMenuItem } from './ki-menu-item.js';
import { MenuEntry } from './menu-selection.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import type { SimpleMenuAction } from './simple-action-menu.js';

interface SimpleMenuRowsProps {
  actions: readonly SimpleMenuAction[];
  first: number;
  entry: OverlayOpenerRef;
}

export function SimpleMenuRows({ actions, first, entry }: SimpleMenuRowsProps) {
  return actions.map(({ key, value, label, ...item }, index) => (
    <MenuEntry.Provider key={key ?? value} value={index === first ? entry : undefined}>
      <KiMenuItem value={value} {...item}>
        {label}
      </KiMenuItem>
    </MenuEntry.Provider>
  ));
}
