import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

type Change = (open: boolean) => void;
type Disclosure = Pick<ViewProps, 'accessibilityActions' | 'onAccessibilityAction'>;

let cache: WeakMap<Change, [Disclosure?, Disclosure?]> | undefined;

export function disclosureActions(
  expanded: boolean,
  disabled: boolean,
  change: Change,
): Disclosure | undefined {
  if (Platform.OS !== 'android' || disabled) return;
  let states = cache?.get(change);
  if (!states) (cache ??= new WeakMap()).set(change, (states = []));
  return (states[expanded ? 1 : 0] ??= {
    accessibilityActions: [{ name: expanded ? 'collapse' : 'expand' }],
    onAccessibilityAction({ nativeEvent: { actionName } }) {
      const open = actionName === 'expand';
      if (open || actionName === 'collapse') change(open);
    },
  });
}
