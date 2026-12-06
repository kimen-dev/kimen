import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

import { announceNative } from './activity.js';
import { useThemeContext } from './theme-context.js';
import type { DisclosureLabels } from './theme-context.js';

export type DisclosureHandlers = Pick<ViewProps, 'accessibilityActions' | 'onAccessibilityAction'>;

function disclosureLabel(operation: string, label: string | undefined): string {
  const name = label?.trim();
  if (operation.includes('{name}')) return operation.replaceAll('{name}', name ?? '').trim();
  return name ? `${operation} ${name}` : operation;
}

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
    label: disclosureLabel(expanded ? labels.collapse : labels.expand, label),
  };
}

export function useStandaloneDisclosure(
  expanded: boolean | undefined,
  disabled: boolean,
  loading: boolean,
  label: string | undefined,
  activate: () => void,
): { expanded: boolean | undefined; handlers: DisclosureHandlers | undefined } {
  const { disclosureLabels } = useThemeContext();
  const state = disabled ? undefined : expanded;
  const androidState = Platform.OS === 'android' ? state : undefined;
  const previous = useRef(androidState);
  useEffect(() => {
    if (loading && androidState !== undefined) return;
    const before = previous.current;
    previous.current = androidState;
    if (androidState === undefined || before === undefined || before === androidState) return;
    announceNative(
      disclosureLabel(androidState ? disclosureLabels.expanded : disclosureLabels.collapsed, label),
    );
  }, [androidState, disclosureLabels, label, loading]);

  if (Platform.OS !== 'android') {
    return { expanded: state, handlers: undefined };
  }
  const action =
    !loading && state !== undefined
      ? clearableDisclosureAction(state, label, disclosureLabels)
      : null;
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
