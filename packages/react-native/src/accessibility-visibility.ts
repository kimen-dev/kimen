import { StyleSheet } from 'react-native';
import type { ViewProps } from 'react-native';

/** Props that hide the node and its descendants from accessibility. */
export function isAccessibilitySubtreeHidden(props: ViewProps): boolean {
  return (
    StyleSheet.flatten(props.style)?.display === 'none' ||
    props.accessibilityElementsHidden === true ||
    props['aria-hidden'] === true ||
    props.importantForAccessibility === 'no-hide-descendants'
  );
}
