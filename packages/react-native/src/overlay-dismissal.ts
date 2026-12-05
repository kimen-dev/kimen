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
  modal: boolean;
  restoration?: OverlayFocusRestoration;
}

function isOpen(phase: DialogPhase): boolean {
  return phase === 'opening' || phase === 'open';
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
  modal: boolean;
  close: (reason: Reason) => void;
  isCurrent: () => boolean;
  shown: () => void;
  settled: () => void;
}

/** Reconcile each settled native window against the latest requested visibility. */
export function useOverlayDismissal<Reason>(
  requestedOpen: boolean,
  onClose: (reason: Reason, fromProp: boolean, attempt: OverlayAttempt) => unknown,
  programmatic: Reason,
  restoreFocus?: () => void,
  requestedModal = true,
): OverlayDismissal<Reason> {
  const [presentation, setPresentation] = useState<Presentation>(() => ({
    phase: requestedOpen ? 'opening' : 'closed',
    attempt: { id: requestedOpen ? 1 : 0 },
    modal: requestedModal,
  }));
  const { phase, attempt, modal } = presentation;
  const current = useRef(presentation);
  const desired = useRef(requestedOpen);
  const previous = useRef(requestedOpen);
  const mounted = useRef(false);
  const requesting = useRef(false);

  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const ownsSurface = useCallback(
    () => mounted.current && current.current.attempt === attempt,
    [attempt],
  );

  const update = useCallback((next: Presentation) => {
    current.current = next;
    setPresentation(next);
  }, []);

  const close = useCallback(
    (reason: Reason, fromProp = false) => {
      if (requesting.current || !ownsSurface() || !isOpen(current.current.phase)) return;

      requesting.current = true;
      try {
        const accepted = onClose(reason, fromProp, attempt) !== false;
        if (!ownsSurface()) return;
        desired.current = !accepted;
        if (!accepted) return;
        update({
          ...current.current,
          phase: 'closing',
          restoration: {
            openingId: attempt.id,
            restoreFocus,
            shouldRestore: () => ownsSurface() && !desired.current,
          },
        });
      } finally {
        requesting.current = false;
      }
    },
    [attempt, onClose, ownsSurface, restoreFocus, update],
  );

  useLayoutEffect(() => {
    const changed = previous.current !== requestedOpen;
    if (changed) {
      previous.current = requestedOpen;
      desired.current = requestedOpen;
    }
    if (changed && !requestedOpen) close(programmatic, true);
    const active = current.current;
    if (active.phase === 'closing') return;
    // Keep an accepted dismissal on its outgoing surface until it settles.
    if (
      active.modal !== requestedModal ||
      nextDialogTransition(active.phase, desired.current) === 'opening'
    ) {
      update({
        phase: desired.current ? 'opening' : 'closed',
        attempt: { id: attempt.id + 1 },
        modal: requestedModal,
      });
    }
  }, [requestedOpen, phase, attempt, close, requestedModal, programmatic, update]);

  return {
    attempt,
    restoration: presentation.restoration,
    open: isOpen(phase),
    modal,
    close,
    isCurrent: () => ownsSurface() && isOpen(current.current.phase),
    shown: () => {
      if (ownsSurface() && current.current.phase === 'opening') {
        update({ ...current.current, phase: 'open' });
      }
    },
    settled: () => {
      if (ownsSurface() && current.current.phase === 'closing') {
        update({ ...current.current, phase: 'closed' });
      }
    },
  };
}
