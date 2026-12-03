import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/** A close request may be vetoed before the presented state is updated. */
export function useOverlayDismissal<Reason>(
  requestedOpen: boolean,
  onClose: (reason: Reason, fromProp: boolean) => unknown,
  programmatic: Reason,
): { open: boolean; close: (reason: Reason) => void } {
  const [open, setOpen] = useState(requestedOpen);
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
      showing.current = true;
      setOpen(true);
    } else {
      close(programmatic, true);
    }
  }, [requestedOpen, close, programmatic]);

  return { open, close };
}
