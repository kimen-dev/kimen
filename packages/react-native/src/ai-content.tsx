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

function mapContent(
  children: ReactNode,
  render: (child: ReactNode) => ReactNode,
): ReactNode[] | null | undefined {
  return Children.map(children, (child) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      const nested = mapContent(child.props.children, render);
      return nested?.length ? cloneElement(child, undefined, nested) : null;
    }
    return render(child);
  });
}

export function normalizeContent(children: ReactNode): ReactNode[] | null | undefined {
  return mapContent(children, (child) => child);
}

export function renderTextContent(children: ReactNode, style: StyleProp<TextStyle>): ReactNode {
  return mapContent(children, (child) =>
    typeof child === 'string' || typeof child === 'number' ? (
      <Text style={style}>{child}</Text>
    ) : (
      child
    ),
  );
}
