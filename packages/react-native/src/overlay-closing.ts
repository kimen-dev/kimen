import { createContext, useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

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
