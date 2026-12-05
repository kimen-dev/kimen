import { MenuSurface } from './menu-surface.js';
import type { MenuSurfaceProps } from './menu-surface-state.js';
import type { SimpleMenuAction } from './simple-action-menu.js';
import { SimpleMenuRows } from './simple-menu-rows.js';

interface ConversationHistoryMenuProps
  extends Pick<
    MenuSurfaceProps,
    'label' | 'open' | 'setOpen' | 'measuredAnchor' | 'closeLabel' | 'onSelect'
  > {
  actions: readonly SimpleMenuAction[];
}

export function ConversationHistoryMenu({ actions, ...surface }: ConversationHistoryMenuProps) {
  const first = actions.findIndex(({ disabled }) => !disabled);
  return (
    <MenuSurface {...surface} anchor={null} placement="bottom-end" firstAction={first !== -1}>
      {(entry) => <SimpleMenuRows actions={actions} first={first} entry={entry} />}
    </MenuSurface>
  );
}
