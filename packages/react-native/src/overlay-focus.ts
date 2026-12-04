import { useCallback, useLayoutEffect, useRef } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { AccessibilityInfo, Platform, findNodeHandle } from 'react-native';
import type { View } from 'react-native';

export type OverlayFocusTarget = ComponentRef<typeof View>;
export type OverlayOpenerRef = RefObject<OverlayFocusTarget | null>;

export function focusOverlayTarget(target: OverlayFocusTarget | null | undefined): void {
  if (!target) return;
  const handle = findNodeHandle(target);
  if (typeof handle !== 'number') return;
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Article XII uses node-handle accessibility focus on the supported RN versions.
  AccessibilityInfo.setAccessibilityFocus(handle);
}

interface OverlayFocusOptions {
  present: boolean;
  presentationId?: number;
  moveFocus: boolean;
  ready?: boolean;
  openerRef?: OverlayOpenerRef | undefined;
  initialFocus?: (() => void) | undefined;
  restoreFocus?: (() => void) | undefined;
  onShow?: (() => void) | undefined;
  /** State update for the latest presentation. */
  onClosed?: (() => void) | undefined;
  /** Completion notification for each presentation that has finished dismissing. */
  onDismissed?: (() => void) | undefined;
}

interface Presentation {
  id: number | undefined;
  openerRef: OverlayOpenerRef | undefined;
  opener: OverlayFocusTarget | null | undefined;
  shown?: boolean;
  entered?: boolean;
}

interface Dismissal {
  presentation: Presentation;
  restoreFocus: OverlayFocusOptions['restoreFocus'];
  onClosed: OverlayFocusOptions['onClosed'];
  onDismissed: OverlayFocusOptions['onDismissed'];
}

export function useOverlayFocus({
  present,
  presentationId,
  moveFocus,
  ready = true,
  openerRef,
  initialFocus,
  restoreFocus,
  onShow,
  onClosed,
  onDismissed,
}: OverlayFocusOptions): {
  target: OverlayOpenerRef;
  onShow: () => void;
  onDismiss: () => void;
} {
  const target = useRef<OverlayFocusTarget>(null);
  const active = useRef<Presentation | null>(null);
  const latest = useRef<Presentation | null>(null);
  const pending = useRef<Dismissal[]>([]);
  const frames = useRef(new Set<number>());

  const finish = useCallback(({ presentation, restoreFocus, onClosed, onDismissed }: Dismissal) => {
    if (latest.current === presentation) {
      if (presentation.openerRef?.current === presentation.opener)
        focusOverlayTarget(presentation.opener);
      restoreFocus?.();
      if (latest.current === presentation) onClosed?.();
    }
    // Completion belongs to this dismissal even when there is a newer presentation.
    onDismissed?.();
  }, []);

  const finishOnFrame = useCallback(
    (dismissal: Dismissal, canceled = false) => {
      const scheduled = frames.current;
      const frame = requestAnimationFrame(() => {
        scheduled.delete(frame);
        if (canceled) dismissal.onDismissed?.();
        else finish(dismissal);
      });
      scheduled.add(frame);
    },
    [finish],
  );

  useLayoutEffect(() => {
    const previous = active.current;
    if (present) {
      if (!previous || previous.id !== presentationId) {
        const opener = moveFocus ? openerRef : undefined;
        latest.current = active.current = {
          id: presentationId,
          openerRef: opener,
          opener: opener?.current,
          shown: previous?.shown === true,
        };
        // A new opening can take over a window that was still animating out.
        // The OS will have no dismissal to report for that handoff.
        if (previous)
          finishOnFrame({ presentation: previous, onDismissed, restoreFocus, onClosed });
      }
      return;
    }
    if (!previous) return;
    const dismissal = { presentation: previous, restoreFocus, onClosed, onDismissed };
    active.current = null;
    if (Platform.OS === 'ios') {
      // An identified opening canceled before onShow may receive no native
      // dismissal at all. It never took focus and cannot reserve a queue slot.
      if (previous.id !== undefined && !previous.shown) {
        finishOnFrame(dismissal, true);
        return;
      }
      // The native Modal reports dismissals in order even if it is visible again.
      pending.current.push(dismissal);
      return;
    }
    finishOnFrame(dismissal);
  }, [
    present,
    presentationId,
    moveFocus,
    openerRef,
    restoreFocus,
    onClosed,
    onDismissed,
    finishOnFrame,
  ]);

  useLayoutEffect(() => {
    const queued = pending.current;
    const scheduled = frames.current;
    return () => {
      for (const frame of scheduled) cancelAnimationFrame(frame);
      scheduled.clear();
      queued.length = 0;
      active.current = null;
      latest.current = null;
    };
  }, []);

  const enter = useCallback(() => {
    const presentation = active.current;
    if (!presentation?.shown || presentation.entered || !moveFocus || !ready) return;
    presentation.entered = true;
    if (initialFocus) initialFocus();
    else focusOverlayTarget(target.current);
  }, [moveFocus, ready, initialFocus]);

  useLayoutEffect(enter, [enter]);

  return {
    target,
    onShow: () => {
      onShow?.();
      if (active.current) active.current.shown = true;
      enter();
    },
    onDismiss: () => {
      const dismissal = pending.current.shift();
      if (dismissal) finish(dismissal);
    },
  };
}
