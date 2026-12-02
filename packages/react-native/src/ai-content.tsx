import { Children, Fragment, cloneElement, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

export function contentItems(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? contentItems(child.props.children)
      : [child],
  );
}

export function plainText(children: ReactNode): string {
  return contentItems(children)
    .filter((child) => typeof child === 'string' || typeof child === 'number')
    .join('');
}

export function renderTextContent(children: ReactNode, style: StyleProp<TextStyle>): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return <Text style={style}>{child}</Text>;
    }
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      return cloneElement(child, undefined, renderTextContent(child.props.children, style));
    }
    return child;
  });
}
