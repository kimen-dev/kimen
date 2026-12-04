import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { OverlayFocusRestoration } from './overlay-focus.js';

/** A close request may be vetoed before the presented state is updated. */
export function useOverlayDismissal<Reason>(
  requestedOpen: boolean,
  onClose: (reason: Reason, fromProp: boolean) => unknown,
  programmatic: Reason,
  restoreFocus: (() => void) | undefined,
): {
  open: boolean;
  openingId: number;
  close: (reason: Reason) => void;
  isCurrent: () => boolean;
  restoration?: OverlayFocusRestoration;
} {
  const [presentation, setPresentation] = useState<{
    open: boolean;
    openingId: number;
    restoration?: OverlayFocusRestoration;
  }>({
    open: requestedOpen,
    openingId: requestedOpen ? 1 : 0,
  });
  const { openingId } = presentation;
  const active = useRef(requestedOpen ? openingId : undefined);
  const requesting = useRef(false);
  const previous = useRef(requestedOpen);

  const close = useCallback(
    (reason: Reason, fromProp = false) => {
      if (active.current !== openingId || requesting.current) return;
      requesting.current = true;
      try {
        if (onClose(reason, fromProp) === false) return;
        if (active.current !== openingId) return;
        active.current = undefined;
        setPresentation({ open: false, openingId, restoration: { openingId, restoreFocus } });
      } finally {
        requesting.current = false;
      }
    },
    [openingId, onClose, restoreFocus],
  );

  useLayoutEffect(() => {
    if (previous.current === requestedOpen) return;
    previous.current = requestedOpen;
    if (requestedOpen) {
      active.current = openingId + 1;
      setPresentation((previous) => ({
        ...previous,
        open: true,
        openingId: openingId + 1,
      }));
    } else {
      close(programmatic, true);
    }
  }, [requestedOpen, openingId, close, programmatic]);

  return { ...presentation, close, isCurrent: () => active.current === openingId };
}
