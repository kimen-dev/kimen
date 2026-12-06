import { isValidElement } from 'react';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import { canonicalGenUiViews } from './genui-registry.js';
import type { KiLinkProps } from './ki-link.js';

export function isNativeLinkType(type: unknown): boolean {
  return (
    typeof type === 'function' &&
    canonicalGenUiViews.get(type as ComponentType<never>) === 'ki-link'
  );
}

export function isNativeLink(node: ReactNode): node is ReactElement<KiLinkProps> {
  return isValidElement<KiLinkProps>(node) && isNativeLinkType(node.type);
}
