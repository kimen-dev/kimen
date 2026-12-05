import { nextDialogTransition } from '#kimen-shared/ki-dialog-presentation';
import type { DialogPhase } from '#kimen-shared/ki-dialog-presentation';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import type { OverlayFocusRestoration } from './overlay-focus.js';

interface OverlayAttempt {
  id: number;
  openingId?: number;
}

interface Presentation {
  phase: DialogPhase;
  attempt: OverlayAttempt;
  restoration?: OverlayFocusRestoration;
}

/** Preserve the props displayed by the outgoing presentation through its exit. */
export function usePresentedProps<T>(props: T, active: boolean): T {
  const presented = useRef(props);
  useLayoutEffect(() => {
    if (active) presented.current = props;
  }, [active, props]);
  return active ? props : presented.current;
}

interface OverlayDismissal<Reason> {
  attempt: OverlayAttempt;
  restoration: OverlayFocusRestoration | undefined;
  open: boolean;
  close: (reason: Reason) => void;
  isCurrent: () => boolean;
  shown: () => void;
  settled: () => void;
}

/** Reconcile each settled native window against the latest requested visibility. */
export function useOverlayDismissal<Reason>(
  requestedOpen: boolean,
  instruction: object,
  onClose: (reason: Reason, fromProp: boolean, attempt: OverlayAttempt) => unknown,
  programmatic: Reason,
  restoreFocus: (() => void) | undefined,
): OverlayDismissal<Reason> {
  const [presentation, setPresentation] = useState<Presentation>(() => ({
    phase: requestedOpen ? 'opening' : 'closed',
    attempt: { id: requestedOpen ? 1 : 0 },
  }));
  const { phase, attempt } = presentation;
  const current = useRef(presentation);
  const desired = useRef(requestedOpen);
  const previous = useRef(instruction);
  const requesting = useRef(false);

  const update = useCallback((next: Presentation) => {
    current.current = next;
    setPresentation(next);
  }, []);

  const close = useCallback(
    (reason: Reason, fromProp = false) => {
      if (
        requesting.current ||
        current.current.attempt !== attempt ||
        (current.current.phase !== 'open' && current.current.phase !== 'opening')
      ) {
        return;
      }

      requesting.current = true;
      try {
        if (onClose(reason, fromProp, attempt) === false) return;
        desired.current = false;
        update({
          phase: 'closing',
          attempt,
          restoration: {
            openingId: attempt.id,
            restoreFocus,
            shouldRestore: () => !desired.current,
          },
        });
      } finally {
        requesting.current = false;
      }
    },
    [attempt, onClose, restoreFocus, update],
  );

  useLayoutEffect(() => {
    // Internal renders reuse the same props. A new host commit can repeat open.
    if (previous.current !== instruction) {
      previous.current = instruction;
      desired.current = requestedOpen;
      if (!requestedOpen) close(programmatic, true);
    }
    if (nextDialogTransition(current.current.phase, desired.current) === 'opening') {
      update({ phase: 'opening', attempt: { id: attempt.id + 1 } });
    }
  }, [requestedOpen, instruction, phase, attempt, close, programmatic, update]);

  return {
    attempt,
    restoration: presentation.restoration,
    open: phase === 'opening' || phase === 'open',
    close,
    isCurrent: () =>
      current.current.attempt === attempt &&
      (current.current.phase === 'opening' || current.current.phase === 'open'),
    shown: () => {
      if (current.current.attempt === attempt && current.current.phase === 'opening') {
        update({ phase: 'open', attempt });
      }
    },
    settled: () => {
      if (current.current.attempt === attempt && current.current.phase === 'closing') {
        update({ phase: 'closed', attempt });
      }
    },
  };
}
