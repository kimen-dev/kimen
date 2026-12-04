import { useCallback, useLayoutEffect, useRef, useState } from 'react';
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

export interface OverlayFocusRestoration {
  openingId: number;
  restoreFocus: (() => void) | undefined;
}

export interface OverlayFocusOptions {
  present: boolean;
  presentationId?: number;
  moveFocus: boolean;
  ready?: boolean;
  openerRef?: OverlayOpenerRef | undefined;
  initialFocus?: (() => void) | undefined;
  restoreFocus?: (() => void) | undefined;
  restoration?: OverlayFocusRestoration | undefined;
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
  phase: 'presenting' | 'shown' | 'entered';
  enter: () => void;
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
  restoration,
  onShow,
  onClosed,
  onDismissed,
}: OverlayFocusOptions): {
  target: OverlayOpenerRef;
  onShow: () => void;
  dismiss: (id: number | undefined) => void;
  retained: readonly number[];
} {
  const target = useRef<OverlayFocusTarget>(null);
  const active = useRef<Presentation | null>(null);
  const presentations = useRef(new Map<number | undefined, Presentation>());
  const [retained, setRetained] = useState<readonly number[]>([]);
  const latest = useRef<Presentation | null>(null);
  const pending = useRef<Dismissal[]>([]);
  const frames = useRef(new Set<number>());

  const finish = useCallback(({ presentation, restoreFocus, onClosed, onDismissed }: Dismissal) => {
    if (latest.current === presentation) {
      if (presentation.openerRef?.current === presentation.opener)
        focusOverlayTarget(presentation.opener);
      if (latest.current === presentation) restoreFocus?.();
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

  const enter = useCallback(
    (presentation: Presentation) => {
      if (presentation.phase !== 'shown' || !moveFocus || !ready) return;
      presentation.phase = 'entered';
      if (initialFocus) initialFocus();
      else focusOverlayTarget(target.current);
    },
    [moveFocus, ready, initialFocus],
  );

  const release = useCallback((id: number | undefined) => {
    if (id !== undefined) setRetained((ids) => ids.filter((entry) => entry !== id));
  }, []);

  useLayoutEffect(() => {
    const previous = active.current;
    if (previous && (!present || previous.id !== presentationId)) {
      const dismissal = {
        presentation: previous,
        restoreFocus:
          restoration && restoration.openingId === previous.id
            ? restoration.restoreFocus
            : restoreFocus,
        onClosed,
        onDismissed,
      };
      presentations.current.delete(previous.id);
      active.current = null;
      if (Platform.OS === 'ios' && (previous.id === undefined || previous.phase !== 'presenting')) {
        pending.current.push(dismissal);
      } else {
        release(previous.id);
        finishOnFrame(dismissal, Platform.OS === 'ios');
      }
    }
    if (!present) return;
    if (!active.current) {
      const opener = moveFocus ? openerRef : undefined;
      const presentation: Presentation = {
        id: presentationId,
        openerRef: opener,
        opener: opener?.current,
        phase: 'presenting',
        enter: () => {
          enter(presentation);
        },
      };
      latest.current = active.current = presentation;
      presentations.current.set(presentationId, presentation);
      // The keyed iOS Modal must survive the render that hides it while its
      // native dismissal is still pending.
      if (Platform.OS === 'ios' && presentationId !== undefined)
        setRetained((ids) => (ids.includes(presentationId) ? ids : [...ids, presentationId]));
    }
    const presentation = active.current;
    presentation.enter = () => {
      enter(presentation);
    };
    presentation.enter();
  }, [
    present,
    presentationId,
    moveFocus,
    openerRef,
    restoreFocus,
    restoration,
    onClosed,
    onDismissed,
    enter,
    release,
    finishOnFrame,
  ]);

  useLayoutEffect(() => {
    const queued = pending.current;
    const scheduled = frames.current;
    const records = presentations.current;
    return () => {
      for (const frame of scheduled) cancelAnimationFrame(frame);
      scheduled.clear();
      queued.length = 0;
      records.clear();
      active.current = null;
      latest.current = null;
    };
  }, []);

  return {
    target,
    retained,
    onShow: () => {
      const presentation = presentations.current.get(presentationId);
      if (presentation?.phase !== 'presenting') return;
      presentation.phase = 'shown';
      onShow?.();
      if (presentations.current.get(presentationId) === presentation) presentation.enter();
    },
    dismiss: (id) => {
      const index = pending.current.findIndex(({ presentation }) => presentation.id === id);
      if (index < 0) return;
      const [dismissal] = pending.current.splice(index, 1);
      release(id);
      if (dismissal) finish(dismissal);
    },
  };
}
