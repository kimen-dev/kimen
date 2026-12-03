import { createContext, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { ViewProps } from 'react-native';

export type OverlayClosingRef = RefObject<boolean>;

/** The modal's logical dismissal state, shared with actions and editors in its content. */
export const OverlayClosing = createContext<OverlayClosingRef | null>(null);

export function useOverlayClosing(open: boolean): OverlayClosingRef {
  const closing = useRef(!open);
  useLayoutEffect(() => {
    closing.current = !open;
    return () => {
      closing.current = true;
    };
  }, [open, closing]);
  return closing;
}

export type OverlayInteractionProps = Pick<
  ViewProps,
  'pointerEvents' | 'accessibilityElementsHidden' | 'importantForAccessibility'
>;

export function overlayInteractionProps(active: boolean): OverlayInteractionProps | undefined {
  return active
    ? undefined
    : {
        pointerEvents: 'none',
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants',
      };
}
