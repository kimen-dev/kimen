import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';

import {
  readAccessibilityProp,
  nativeHidden,
  nativeLabelledBy,
  nativeName,
} from './accessibility-props.js';

/** Read text without rendering opaque components. Native View names join child labels with a comma. */
export function plainText(
  children: ReactNode,
  container: 'view' | 'text' = 'view',
): string | undefined {
  const values: string[] = [];
  for (const child of Children.toArray(children)) {
    if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
      values.push(String(child));
    } else if (
      isValidElement<ViewProps>(child) &&
      (child.type === Fragment ||
        child.type === Text ||
        (container === 'view' && child.type === View))
    ) {
      const props = child.props;
      if (StyleSheet.flatten(props.style)?.display === 'none') continue;
      if (
        readAccessibilityProp(props, nativeName) !== undefined ||
        readAccessibilityProp(props, nativeLabelledBy) !== undefined ||
        readAccessibilityProp(props, nativeHidden) ||
        props.importantForAccessibility === 'no-hide-descendants'
      )
        return undefined;
      const nested = plainText(props.children, child.type === Text ? 'text' : container);
      if (nested === undefined) return undefined;
      values.push(nested);
    } else {
      return undefined;
    }
  }
  return container === 'text' ? values.join('') : values.filter(Boolean).join(', ');
}
