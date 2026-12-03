import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import type { TextStyle } from 'react-native';

/** Keep inline text valid when a React slot is mounted inside a native View. */
export function nativeContent(children: ReactNode, style?: TextStyle): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === 'number' || typeof child === 'string')
      return <Text style={style}>{child}</Text>;
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      return <Fragment key={child.key}>{nativeContent(child.props.children, style)}</Fragment>;
    }
    return child;
  });
}
