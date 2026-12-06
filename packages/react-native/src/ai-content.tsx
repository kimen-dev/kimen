import { Children, Fragment, cloneElement, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

import { authoredChildren } from './authored-children.js';

export { authoredChildren as contentItems };

export function plainText(children: ReactNode): string {
  return authoredChildren(children)
    .filter((child) => typeof child === 'string' || typeof child === 'number')
    .join('');
}

// Cache the authored iterable so a retry never requests another cursor.
const iterableContent = new WeakMap<Iterable<ReactNode>, ReactNode[]>();

function replayIterables(children: ReactNode): ReactNode {
  if (Array.isArray(children)) return children.map(replayIterables);
  if (typeof children !== 'object' || children === null || !(Symbol.iterator in children))
    return children;

  const cached = iterableContent.get(children);
  if (cached) return cached;

  const items = Array.from(children, replayIterables);
  iterableContent.set(children, items);
  return items;
}

export function normalizeContent(children: ReactNode): ReactNode[] | null | undefined {
  return Children.map(replayIterables(children), (child) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      const nested = normalizeContent(child.props.children);
      return nested?.length ? cloneElement(child, undefined, nested) : null;
    }
    return child;
  });
}

export function renderTextContent(children: ReactNode, style: StyleProp<TextStyle>): ReactNode {
  return authoredChildren(children).map((child, index) =>
    typeof child !== 'object' ? (
      <Text key={index} style={style}>
        {child}
      </Text>
    ) : (
      child
    ),
  );
}
