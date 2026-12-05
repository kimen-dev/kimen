import { useState } from 'react';
import { Text, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { menuItemPresentation, menuItemTextStyle } from './menu-item-presentation.js';
import { MenuSurface } from './menu-surface.js';
import type { MenuSurfaceProps } from './menu-surface.js';
import { useComponentTheme } from './theme-context.js';

export interface SimpleMenuAction extends Pick<KiMenuItemProps, 'tone'> {
  value: string;
  label: string;
}

interface SimpleActionMenuProps
  extends Pick<MenuSurfaceProps, 'anchor' | 'closeLabel' | 'placement' | 'onSelect'> {
  actions: readonly SimpleMenuAction[];
}

/** Plain-text commands share the menu surface, focus and presentation. */
export function SimpleActionMenu({ actions, ...surface }: SimpleActionMenuProps) {
  const [open, setOpen] = useState(false);
  const { tokens } = useComponentTheme('ki-menu');
  return (
    <MenuSurface {...surface} open={open} setOpen={setOpen} firstAction={actions.length > 0}>
      {(entry, report) =>
        actions.map(({ value, label, tone }, index) => (
          <CompositeAction
            key={value}
            label={label.trim()}
            controlRef={index === 0 ? entry : undefined}
            accessibilityRole="menuitem"
            onActivate={() => {
              report({ value }, true);
            }}
            {...menuItemPresentation(tokens, tone)}
          >
            {(ink) => (
              <View style={{ flex: 1 }}>
                {!!label && <Text style={menuItemTextStyle(tokens, ink)}>{label}</Text>}
              </View>
            )}
          </CompositeAction>
        ))
      }
    </MenuSurface>
  );
}
