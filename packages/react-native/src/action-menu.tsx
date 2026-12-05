import type { ReactElement, ReactNode } from 'react';

import { DeferredCompositeSheet } from './deferred-composite-sheet.js';
import type { KiMenuProps } from './generated/ki-menu.js';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import { KiMenuGroup } from './ki-menu-group.js';
import { MenuEntry } from './menu-selection.js';
import { useMenuSurface } from './menu-surface-state.js';
import { useOverlayValue } from './overlay-value.js';

type Action = ReactElement<KiMenuItemProps>;
interface Group {
  label: string;
  items: readonly Action[];
}

interface ActionMenuProps extends Pick<KiMenuProps, 'anchor' | 'label' | 'open' | 'onKiSelect'> {
  closeLabel: string;
  placement: NonNullable<KiMenuProps['placement']>;
  header?: ReactNode;
  actions: readonly (Action | Group)[];
}

/** Composite owners supply their action roster and checked state. */
export function ActionMenu({
  actions,
  anchor,
  header,
  open: requested,
  onKiSelect,
  ...surface
}: ActionMenuProps) {
  const [open, setOpen] = useOverlayValue(requested ?? false, requested !== undefined);
  const first = actions
    .flatMap((action) => ('items' in action ? action.items : [action]))
    .find((item) => !item.props.disabled);

  return useMenuSurface(
    {
      ...surface,
      anchor,
      open,
      setOpen,
      firstAction: first !== undefined,
      onSelect: onKiSelect,
      header: () => header,
      children: (entry) => {
        const row = (item: Action, index: number) => (
          <MenuEntry.Provider key={item.key ?? index} value={item === first ? entry : undefined}>
            {item}
          </MenuEntry.Provider>
        );
        return actions.map((action, index) =>
          'items' in action ? (
            <KiMenuGroup key="group" label={action.label}>
              {action.items.map(row)}
            </KiMenuGroup>
          ) : (
            row(action, index)
          ),
        );
      },
    },
    DeferredCompositeSheet,
  );
}
