import { Children, Fragment, cloneElement, isValidElement, useRef } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import type { ViewProps } from 'react-native';

import type { OverlayFocusTarget } from './overlay-focus.js';

interface EntryProps
  extends Pick<
    ViewProps,
    'accessibilityElementsHidden' | 'accessibilityState' | 'focusable' | 'importantForAccessibility'
  > {
  children?: ReactNode;
  disabled?: boolean;
  editable?: boolean;
  ref?: Ref<OverlayFocusTarget>;
}

export function useAuthoredOverlayEntry(
  children: ReactNode,
  enabled: boolean,
): {
  children: ReactNode;
  target: RefObject<OverlayFocusTarget | null>;
} {
  const target = useRef<OverlayFocusTarget>(null);
  let assigned = false;
  let original: Ref<OverlayFocusTarget> | undefined;

  function bind(nodes: ReactNode): ReactNode {
    return Children.map(nodes, (node) => {
      if (assigned || !isValidElement<EntryProps>(node)) return node;
      const { props, type } = node;
      if (
        props.accessibilityElementsHidden ||
        props.importantForAccessibility === 'no-hide-descendants'
      )
        return node;
      if (type === View || type === Fragment) return cloneElement(node, {}, bind(props.children));
      if (
        (type !== TextInput && type !== Pressable) ||
        props.disabled ||
        props.accessibilityState?.disabled ||
        props.focusable === false ||
        props.editable === false
      ) {
        return node;
      }
      assigned = true;
      original = props.ref;
      return cloneElement(node, { ref: attach });
    });
  }

  const attach = (view: OverlayFocusTarget | null) => {
    target.current = view;
    const cleanup = typeof original === 'function' ? original(view) : undefined;
    if (original && typeof original !== 'function') original.current = view;
    return () => {
      target.current = null;
      if (typeof cleanup === 'function') cleanup();
      else if (typeof original === 'function') original(null);
      else if (original) original.current = null;
    };
  };
  return { children: enabled ? bind(children) : children, target };
}
