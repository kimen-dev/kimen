import { Children, Fragment, cloneElement, isValidElement } from 'react';
import type { ReactNode } from 'react';

type Child = ReturnType<typeof Children.toArray>[number];

/** Flatten transparent collections while retaining scoped React keys and refs. */
export function authoredChildren(children: ReactNode, scope = ''): Child[] {
  return Children.toArray(children).flatMap((node) => {
    if (!isValidElement<{ children?: ReactNode }>(node)) return [node];
    if (node.type === Fragment)
      return authoredChildren(node.props.children, scope + JSON.stringify(node.key));
    return [scope ? cloneElement(node, { key: scope + JSON.stringify(node.key) }) : node];
  });
}
