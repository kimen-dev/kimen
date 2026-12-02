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

// Suspended mounts can discard useMemo before a one-shot iterator is rendered again.
const iteratorContent = new WeakMap<Iterator<ReactNode>, ReactNode[]>();

function replayIterables(children: ReactNode): ReactNode {
  if (Array.isArray(children)) return children.map(replayIterables);
  if (typeof children !== 'object' || children === null || !(Symbol.iterator in children))
    return children;

  const iterator = children[Symbol.iterator]();
  const cached = iteratorContent.get(iterator);
  if (cached) return cached;

  const items = Array.from({ [Symbol.iterator]: () => iterator }, replayIterables);
  iteratorContent.set(iterator, items);
  return items;
}

function mapContent(
  children: ReactNode,
  render: (child: ReactNode) => ReactNode,
  prepare?: (children: ReactNode) => ReactNode,
): ReactNode[] | null | undefined {
  return Children.map(prepare ? prepare(children) : children, (child) => {
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      const nested = mapContent(child.props.children, render, prepare);
      return nested?.length ? cloneElement(child, undefined, nested) : null;
    }
    return render(child);
  });
}

export function normalizeContent(children: ReactNode): ReactNode[] | null | undefined {
  return mapContent(children, (child) => child, replayIterables);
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
