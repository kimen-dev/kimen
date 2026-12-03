import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

export function disclosureActions(
  expanded: boolean,
  disabled: boolean,
  change: (open: boolean) => void,
): Pick<ViewProps, 'accessibilityActions' | 'onAccessibilityAction'> {
  if (Platform.OS !== 'android' || disabled) return {};
  return {
    accessibilityActions: [{ name: expanded ? 'collapse' : 'expand' }],
    onAccessibilityAction({ nativeEvent: { actionName } }) {
      if (actionName === 'expand') change(true);
      if (actionName === 'collapse') change(false);
    },
  };
}
