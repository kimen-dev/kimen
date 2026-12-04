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
  id: number;
  openerRef: OverlayOpenerRef | undefined;
  opener: OverlayFocusTarget | null | undefined;
  phase: 'presenting' | 'shown' | 'entered';
  onShow: OverlayFocusOptions['onShow'];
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
}: OverlayFocusOptions & { presentationId: number }): {
  target: OverlayOpenerRef;
  show: (id: number) => void;
  dismiss: (id: number) => void;
  retained: readonly number[];
} {
  const target = useRef<OverlayFocusTarget>(null);
  const active = useRef<Presentation | null>(null);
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
    (dismissal: Dismissal) => {
      const scheduled = frames.current;
      const frame = requestAnimationFrame(() => {
        scheduled.delete(frame);
        finish(dismissal);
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

  const release = useCallback((id: number) => {
    setRetained((ids) => ids.filter((entry) => entry !== id));
  }, []);

  useLayoutEffect(() => {
    const previous = active.current;
    if (previous && (!present || previous.id !== presentationId)) {
      const dismissal = {
        presentation: previous,
        restoreFocus:
          restoration?.openingId === previous.id ? restoration.restoreFocus : restoreFocus,
        onClosed,
        onDismissed,
      };
      active.current = null;
      if (Platform.OS === 'ios') {
        pending.current.push(dismissal);
      } else if (previous.phase !== 'presenting') {
        finishOnFrame(dismissal);
      }
    }
    if (!present) return;
    if (!active.current) {
      // Keep at most one canceled attempt awaiting late evidence. When a
      // successor takes ownership, only confirmed presentations still owe a close.
      const prior = latest.current;
      if (prior?.phase === 'presenting') {
        pending.current = pending.current.filter(({ presentation }) => presentation !== prior);
        release(prior.id);
      }
      const opener = moveFocus ? openerRef : undefined;
      const presentation: Presentation = {
        id: presentationId,
        openerRef: opener,
        opener: opener?.current,
        phase: 'presenting',
        onShow,
      };
      latest.current = active.current = presentation;
      if (Platform.OS === 'ios')
        setRetained((ids) => (ids.includes(presentationId) ? ids : [...ids, presentationId]));
    }
    const presentation = active.current;
    presentation.onShow = onShow;
    enter(presentation);
  }, [
    present,
    presentationId,
    moveFocus,
    openerRef,
    restoreFocus,
    restoration,
    onShow,
    onClosed,
    onDismissed,
    enter,
    release,
    finishOnFrame,
  ]);

  useLayoutEffect(() => {
    const scheduled = frames.current;
    return () => {
      for (const frame of scheduled) cancelAnimationFrame(frame);
      scheduled.clear();
      pending.current.length = 0;
      active.current = null;
      latest.current = null;
    };
  }, []);

  return {
    target,
    retained,
    show: (id) => {
      const presentation = latest.current;
      if (presentation?.id !== id || presentation.phase !== 'presenting') return;
      presentation.phase = 'shown';
      presentation.onShow?.();
      if (active.current === presentation) enter(presentation);
    },
    dismiss: (id) => {
      const index = pending.current.findIndex(({ presentation }) => presentation.id === id);
      if (index < 0) return;
      const [dismissal] = pending.current.splice(index, 1);
      release(id);
      if (!dismissal) return;
      if (dismissal.presentation.phase !== 'presenting') finish(dismissal);
      else if (latest.current === dismissal.presentation) latest.current = null;
    },
  };
}
