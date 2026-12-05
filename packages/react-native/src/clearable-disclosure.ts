import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

import { resolveKiTreeItemProps } from './generated/ki-tree-item.js';
import { useThemeContext } from './theme-context.js';

export type DisclosureHandlers = Pick<ViewProps, 'accessibilityActions' | 'onAccessibilityAction'>;

export function clearableDisclosureAction(
  expanded: boolean,
  label: string,
): {
  name: string;
  label: string;
} {
  // RN Android persists the expanded tag for the standard action IDs.
  return { name: expanded ? 'kimen-collapse' : 'kimen-expand', label };
}

export function useStandaloneDisclosure(
  expanded: boolean | undefined,
  unavailable: boolean,
  label: string | undefined,
  activate: () => void,
): { expanded: boolean | undefined; handlers: DisclosureHandlers | undefined } {
  const { disclosureLabels } = useThemeContext();
  const available = !unavailable && expanded !== undefined;
  if (Platform.OS !== 'android') {
    return { expanded: available ? expanded : undefined, handlers: undefined };
  }
  const action = available
    ? clearableDisclosureAction(expanded, label?.trim() ? label : fallbackLabel(expanded))
    : null;
  function fallbackLabel(open: boolean) {
    const localized = open ? disclosureLabels?.collapse : disclosureLabels?.expand;
    if (localized?.trim()) return localized;
    const defaults = resolveKiTreeItemProps({ itemKey: '' });
    return open ? defaults.collapseLabel : defaults.expandLabel;
  }
  return {
    expanded: undefined,
    handlers: {
      accessibilityActions: action ? [action] : [],
      onAccessibilityAction: action
        ? ({ nativeEvent }) => {
            if (nativeEvent.actionName === action.name) activate();
          }
        : undefined,
    },
  };
}
