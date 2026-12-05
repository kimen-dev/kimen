import { StyleSheet } from 'react-native';
import type { ViewProps } from 'react-native';

export function isDisplayHidden({ style }: ViewProps): boolean {
  return StyleSheet.flatten(style)?.display === 'none';
}

/** Props that hide the node and its descendants from accessibility. */
export function isAccessibilitySubtreeHidden(props: ViewProps): boolean {
  return (
    isDisplayHidden(props) ||
    (props['aria-hidden'] ?? props.accessibilityElementsHidden) === true ||
    props.importantForAccessibility === 'no-hide-descendants'
  );
}
