import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

import { useThemeContext } from './theme-context.js';
import type { DisclosureLabels } from './theme-context.js';

export type DisclosureHandlers = Pick<ViewProps, 'accessibilityActions' | 'onAccessibilityAction'>;

export function clearableDisclosureAction(
  expanded: boolean,
  label: string | undefined,
  labels: DisclosureLabels,
): {
  name: string;
  label: string;
} {
  // RN Android persists the expanded tag for the standard action IDs.
  return {
    name: expanded ? 'kimen-collapse' : 'kimen-expand',
    label: label?.trim() ? label : expanded ? labels.collapse : labels.expand,
  };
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
  const action = available ? clearableDisclosureAction(expanded, label, disclosureLabels) : null;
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
