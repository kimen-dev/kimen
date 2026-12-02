import { createContext, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { ViewProps } from 'react-native';

/** Stays readable by handlers already queued against the departing native tree. */
export const OverlayClosing = createContext<RefObject<boolean> | null>(null);

export function useOverlayClosing(open: boolean): RefObject<boolean> {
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
