import type { ReactNode } from 'react';
import { MenuAnchor, menuAnchorAction } from './menu-anchor.js';
import { MenuHostChecked } from './menu-selection.js';
import { SimpleActionMenu } from './simple-action-menu.js';
import type { SimpleMenuAction } from './simple-action-menu.js';

export function ToolbarOverflow({
  label,
  closeLabel,
  docked,
  compact,
  fill,
  ink,
  onFocus,
  onBlur,
  children,
  actions,
}: {
  label: string;
  closeLabel: string;
  docked: boolean;
  compact: number;
  fill: string;
  ink: string;
  onFocus: () => void;
  onBlur: () => void;
  children: ReactNode;
  actions: readonly SimpleMenuAction[];
}) {
  return (
    <MenuHostChecked.Provider value>
      <SimpleActionMenu
        label={label}
        closeLabel={closeLabel}
        placement={docked ? 'top-end' : 'bottom-end'}
        onSelect={undefined}
        anchor={
          <MenuAnchor
            accessibilityLabel={label}
            compact={compact}
            fill={fill}
            ink={ink}
            onFocus={onFocus}
            onBlur={onBlur}
            onAccessibilityTap={menuAnchorAction}
          >
            {children}
          </MenuAnchor>
        }
        actions={actions}
      />
    </MenuHostChecked.Provider>
  );
}
