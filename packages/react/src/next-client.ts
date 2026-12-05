'use client';

import { observeRoot } from '@kimen/elements/loader';
import {
  type CSSProperties,
  type ReactElement,
  createElement,
  useEffect,
  useRef,
  useState,
} from 'react';

interface HydratedHostProps {
  tagName: string;
  attributes: Record<string, string | boolean>;
  style?: CSSProperties | undefined;
  html: string;
}

export function HydratedHost({
  tagName,
  attributes,
  style,
  html,
}: HydratedHostProps): ReactElement {
  const ref = useRef<HTMLElement>(null);
  // A refresh may carry different Stencil annotations for the same slots.
  // Keep the parser-owned descendants and the initial hydration ID for this mount.
  const [initial] = useState(() => ({
    hydrationId: attributes['s-id'],
    markup: { __html: html },
  }));
  useEffect(() => {
    if (ref.current) void observeRoot(ref.current);
  }, []);
  return createElement(tagName, {
    ...attributes,
    's-id': initial.hydrationId,
    ref,
    style,
    // React owns this host and Stencil owns the parser-created descendants.
    suppressHydrationWarning: true,
    dangerouslySetInnerHTML: initial.markup,
  });
}
