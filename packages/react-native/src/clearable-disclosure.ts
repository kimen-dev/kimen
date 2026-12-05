import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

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

export function standaloneDisclosure(
  expanded: boolean | undefined,
  unavailable: boolean,
  label: string | undefined,
  activate: (() => void) | undefined,
): { expanded: boolean | undefined; handlers: DisclosureHandlers | undefined } {
  const available = !unavailable && expanded !== undefined;
  if (Platform.OS !== 'android') {
    return { expanded: available ? expanded : undefined, handlers: undefined };
  }
  const action = available && label && activate ? clearableDisclosureAction(expanded, label) : null;
  return {
    expanded: undefined,
    handlers: {
      accessibilityActions: action ? [action] : [],
      onAccessibilityAction: action
        ? ({ nativeEvent }) => {
            if (nativeEvent.actionName === action.name) activate?.();
          }
        : undefined,
    },
  };
}
