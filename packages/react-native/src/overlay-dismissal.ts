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
  const showing = useRef(requestedOpen);
  const requesting = useRef(false);
  const previous = useRef(requestedOpen);

  const close = useCallback(
    (reason: Reason, fromProp = false) => {
      if (!showing.current || requesting.current) return;
      requesting.current = true;
      try {
        if (onClose(reason, fromProp) === false) return;
        showing.current = false;
        setPresentation(({ openingId }) => ({
          open: false,
          openingId,
          restoration: { openingId, restoreFocus },
        }));
      } finally {
        requesting.current = false;
      }
    },
    [onClose, restoreFocus],
  );

  useLayoutEffect(() => {
    if (previous.current === requestedOpen) return;
    previous.current = requestedOpen;
    if (requestedOpen) {
      showing.current = true;
      setPresentation((previous) => ({
        ...previous,
        open: true,
        openingId: previous.openingId + 1,
      }));
    } else {
      close(programmatic, true);
    }
  }, [requestedOpen, close, programmatic]);

  return { ...presentation, close };
}
