import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { OverlayFocusRestoration } from './overlay-focus.js';

interface OverlayAttempt {
  id: number;
  openingId?: number;
}

/** A close request may be vetoed before the presented state is updated. */
export function useOverlayDismissal<Reason>(
  requestedOpen: boolean,
  onClose: (reason: Reason, fromProp: boolean, attempt: OverlayAttempt) => unknown,
  programmatic: Reason,
  restoreFocus: (() => void) | undefined,
): {
  open: boolean;
  attempt: OverlayAttempt;
  close: (reason: Reason) => void;
  isCurrent: () => boolean;
  restoration?: OverlayFocusRestoration;
} {
  const [presentation, setPresentation] = useState<{
    open: boolean;
    attempt: OverlayAttempt;
    restoration?: OverlayFocusRestoration;
  }>(() => ({
    open: requestedOpen,
    attempt: { id: requestedOpen ? 1 : 0 },
  }));
  const { attempt } = presentation;
  const active = useRef(requestedOpen ? attempt : undefined);
  const requesting = useRef(false);
  const previous = useRef(requestedOpen);

  const close = useCallback(
    (reason: Reason, fromProp = false) => {
      if (active.current !== attempt || requesting.current) return;
      requesting.current = true;
      try {
        if (onClose(reason, fromProp, attempt) === false) return;
        if (active.current !== attempt) return;
        active.current = undefined;
        setPresentation({
          open: false,
          attempt,
          restoration: { openingId: attempt.id, restoreFocus },
        });
      } finally {
        requesting.current = false;
      }
    },
    [attempt, onClose, restoreFocus],
  );

  useLayoutEffect(() => {
    if (previous.current === requestedOpen) return;
    previous.current = requestedOpen;
    if (requestedOpen) {
      const next = { id: attempt.id + 1 };
      active.current = next;
      setPresentation((previous) => ({
        ...previous,
        open: true,
        attempt: next,
      }));
    } else {
      close(programmatic, true);
    }
  }, [requestedOpen, attempt, close, programmatic]);

  return { ...presentation, close, isCurrent: () => active.current === attempt };
}
