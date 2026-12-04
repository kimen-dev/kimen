import { createContext, use, useLayoutEffect, useRef } from 'react';

/** A host that renders a sheet already open may leave entry focus to the OS. */
export const SheetFocusOnMount = createContext(true);

export function useSheetEntryFocus(open: boolean): boolean {
  const focusOnMount = use(SheetFocusOnMount);
  const allowFocus = useRef(focusOnMount || !open);
  useLayoutEffect(() => {
    if (!open) allowFocus.current = true;
  }, [open]);
  return allowFocus.current;
}
