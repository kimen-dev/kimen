import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { OverlayClosingRef } from './overlay-closing.js';

/** A close request may be vetoed before the presented state is updated. */
export function useOverlayDismissal<Reason>(
  requestedOpen: boolean,
  onClose: (reason: Reason, fromProp: boolean) => unknown,
  programmatic: Reason,
): { open: boolean; close: (reason: Reason) => void; closing: OverlayClosingRef } {
  const [open, setOpen] = useState(requestedOpen);
  const closing = useRef(!requestedOpen);
  const requesting = useRef(false);
  const previous = useRef(requestedOpen);

  const close = useCallback(
    (reason: Reason, fromProp = false) => {
      if (closing.current || requesting.current) return;
      requesting.current = true;
      try {
        if (onClose(reason, fromProp) === false) return;
        closing.current = true;
        setOpen(false);
      } finally {
        requesting.current = false;
      }
    },
    [onClose],
  );

  useLayoutEffect(() => {
    if (previous.current === requestedOpen) return;
    previous.current = requestedOpen;
    if (requestedOpen) {
      closing.current = false;
      setOpen(true);
    } else {
      close(programmatic, true);
    }
  }, [requestedOpen, close, programmatic]);

  return { open, close, closing };
}
