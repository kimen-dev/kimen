import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';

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
