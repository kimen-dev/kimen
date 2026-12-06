import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';

/** Flatten transparent collections. React scopes keys on the returned arrays. */
export function authoredChildren(children: ReactNode): ReturnType<typeof Children.toArray> {
  return (
    Children.map(children, (child) =>
      isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
        ? authoredChildren(child.props.children)
        : child,
    ) ?? []
  );
}
