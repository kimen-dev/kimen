import { use } from 'react';
import type { ContextType } from 'react';

import { disclosureActions } from './disclosure-actions.js';
import { GroupedControl } from './grouped-control.js';

/** Supplies Android actions to an enabled disclosure's native host. */
export function useDisclosurePresentation(
  expanded: boolean,
  change: (open: boolean) => void,
): ContextType<typeof GroupedControl> {
  const group = use(GroupedControl);
  const actions = disclosureActions(expanded, false, change);
  return actions ? { ...group, host: { ...group?.host, ...actions } } : group;
}
