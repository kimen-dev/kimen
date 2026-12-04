'use client';

import { observeRoot } from '@kimen/elements/loader';
import { type CSSProperties, type ReactElement, createElement, useEffect, useRef } from 'react';

interface HydratedHostProps {
  tagName: string;
  attributes: Record<string, string>;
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
  useEffect(() => {
    if (ref.current) void observeRoot(ref.current);
  }, []);
  return createElement(tagName, {
    ...attributes,
    ref,
    style,
    // React owns this host and Stencil owns the parser-created descendants.
    suppressHydrationWarning: true,
    dangerouslySetInnerHTML: { __html: html },
  });
}
