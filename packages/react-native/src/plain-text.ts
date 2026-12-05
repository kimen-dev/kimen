import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import type { TextProps } from 'react-native';

import { resolveAccessibilityProps } from './accessibility-props.js';

/** Text that is available without rendering a custom component. */
export function plainText(children: ReactNode): string | undefined {
  const values: string[] = [];
  for (const child of Children.toArray(children)) {
    if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
      values.push(String(child));
    } else if (
      isValidElement<TextProps>(child) &&
      (child.type === Fragment || child.type === Text)
    ) {
      const { name, labelledBy, hidden } = resolveAccessibilityProps(child.props);
      if (name !== undefined || labelledBy !== undefined || hidden) return undefined;
      const nested = plainText(child.props.children);
      if (nested === undefined) return undefined;
      values.push(nested);
    } else {
      return undefined;
    }
  }
  return values.join('');
}
