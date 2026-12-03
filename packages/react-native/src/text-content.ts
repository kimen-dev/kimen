import { Children, isValidElement } from 'react';
import type { ReactNode } from 'react';

export function textContent(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
        return String(child).trim();
      }
      if (isValidElement<{ children?: ReactNode }>(child)) return textContent(child.props.children);
      return '';
    })
    .filter(Boolean)
    .join(' ');
}
