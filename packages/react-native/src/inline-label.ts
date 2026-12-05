import { Fragment, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text } from 'react-native';
import type { ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden, isDisplayHidden } from './accessibility-visibility.js';

/** Reads authored inline text without entering custom components. */
export function inlineLabel(
  children: ReactNode,
  visible = false,
  exclude?: (child: ReactElement<ViewProps>) => boolean,
): string {
  if (Array.isArray(children))
    return children.map((child: ReactNode) => inlineLabel(child, visible, exclude)).join('');
  if (typeof children === 'string' || typeof children === 'number' || typeof children === 'bigint')
    return String(children);
  if (
    !isValidElement<ViewProps>(children) ||
    (children.type !== Text && children.type !== Fragment)
  )
    return '';
  const { props } = children;
  if (
    (visible ? isDisplayHidden(props) : isAccessibilitySubtreeHidden(props)) ||
    exclude?.(children)
  )
    return '';
  const name =
    visible || props.importantForAccessibility === 'no'
      ? undefined
      : (props['aria-label'] ?? props.accessibilityLabel);
  return name ?? inlineLabel(props.children, visible, exclude);
}
