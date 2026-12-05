'use client';

import { observeRoot } from '@kimen/elements/loader';
import {
  type CSSProperties,
  type ReactElement,
  createElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

interface HydratedHostProps {
  tagName: string;
  attributes: Record<string, string | boolean>;
  style?: CSSProperties | undefined;
  html: string;
  clientHtml: string;
}

const reflectedGlobalAttributes = ['draggable', 'spellcheck', 'translate', 'hidden'] as const;

export function HydratedHost({
  tagName,
  attributes,
  style,
  html,
  clientHtml,
}: HydratedHostProps): ReactElement {
  const ref = useRef<HTMLElement>(null);
  const previousAttributes = useRef(attributes);
  // The document parser installs the server roots. A fresh client mount
  // gives Stencil the authored slots before the host connects.
  const [initial] = useState(() => {
    const server = typeof window === 'undefined';
    return {
      hydrationId: server ? attributes['s-id'] : undefined,
      markup: { __html: server ? html : clientHtml },
    };
  });
  useLayoutEffect(() => {
    const host = ref.current;
    if (!host) return;
    for (const name of reflectedGlobalAttributes) {
      const value = attributes[name];
      // React's custom-element path writes native properties. Their boolean
      // setters can coerce serialized enumerated values such as "false".
      if (typeof value === 'string') {
        if (host.getAttribute(name) !== value) host.setAttribute(name, value);
      } else if (value === undefined && typeof previousAttributes.current[name] === 'string') {
        host.removeAttribute(name);
      }
    }
    previousAttributes.current = attributes;
  }, [attributes]);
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
