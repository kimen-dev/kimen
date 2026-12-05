import type { ViewProps } from 'react-native';

// RN 0.88 keeps the native expanded tag when the field is omitted and also
// writes it when an Android standard action is performed.
export function androidDisclosureNode(): {
  actions: (props: Pick<ViewProps, 'accessibilityState' | 'accessibilityActions'>) => string[];
  perform: (action: string) => void;
} {
  let expanded: boolean | undefined;
  return {
    actions(props) {
      expanded = props.accessibilityState?.expanded ?? expanded;
      return [
        ...(expanded === undefined ? [] : [expanded ? 'collapse' : 'expand']),
        ...(props.accessibilityActions ?? []).map(({ name }) => name),
      ];
    },
    perform(action) {
      if (action === 'expand' || action === 'collapse') expanded = action === 'expand';
    },
  };
}
