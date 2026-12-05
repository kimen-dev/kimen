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
  shouldRestore?: () => boolean;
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
  onSettled?: (() => void) | undefined;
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
  onSettled: OverlayFocusOptions['onSettled'];
  shouldRestore: OverlayFocusRestoration['shouldRestore'];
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
  onSettled,
}: OverlayFocusOptions & { presentationId: number }): {
  target: OverlayOpenerRef;
  show: (id: number) => void;
  dismiss: (id: number) => void;
} {
  const target = useRef<OverlayFocusTarget>(null);
  const [shownId, setShownId] = useState<number>();
  const active = useRef<Presentation | null>(null);
  const latest = useRef<Presentation | null>(null);
  const pending = useRef<Dismissal | undefined>(undefined);
  const frames = useRef(new Set<number>());

  const finish = useCallback((dismissal: Dismissal) => {
    const { presentation, restoreFocus, onClosed, onDismissed, onSettled, shouldRestore } =
      dismissal;
    try {
      if (latest.current === presentation && (shouldRestore?.() ?? true)) {
        if (presentation.openerRef?.current === presentation.opener)
          focusOverlayTarget(presentation.opener);
        if (latest.current === presentation) restoreFocus?.();
        if (latest.current === presentation) onClosed?.();
      }
      onDismissed?.();
    } finally {
      onSettled?.();
    }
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

  useLayoutEffect(() => {
    const previous = active.current;
    if (previous && (!present || previous.id !== presentationId)) {
      const dismissal = {
        presentation: previous,
        restoreFocus:
          restoration?.openingId === previous.id ? restoration.restoreFocus : restoreFocus,
        onClosed,
        onDismissed,
        onSettled,
        shouldRestore: restoration?.shouldRestore,
      };
      active.current = null;
      if (Platform.OS === 'ios' || previous.phase === 'presenting') {
        pending.current = dismissal;
        // An unconfirmed presentation may never get a native dismissal.
        // Keep its late evidence until a successor owns the window.
        if (previous.phase === 'presenting') onSettled?.();
      } else {
        finishOnFrame(dismissal);
      }
    }
    if (!present) return;
    if (!active.current) {
      // Keep at most one canceled attempt awaiting late evidence. When a
      // successor takes ownership, only confirmed presentations still owe a close.
      if (latest.current?.phase === 'presenting') pending.current = undefined;
      const opener = moveFocus ? openerRef : undefined;
      const presentation: Presentation = {
        id: presentationId,
        openerRef: opener,
        opener: opener?.current,
        phase: 'presenting',
        onShow,
      };
      latest.current = active.current = presentation;
    }
    const presentation = active.current;
    presentation.onShow = onShow;
    if (shownId === presentation.id) enter(presentation);
  }, [
    present,
    presentationId,
    shownId,
    moveFocus,
    openerRef,
    restoreFocus,
    restoration,
    onShow,
    onClosed,
    onDismissed,
    onSettled,
    enter,
    finishOnFrame,
  ]);

  useLayoutEffect(() => {
    const scheduled = frames.current;
    return () => {
      for (const frame of scheduled) cancelAnimationFrame(frame);
      scheduled.clear();
      pending.current = undefined;
      active.current = null;
      latest.current = null;
    };
  }, []);

  return {
    target,
    show: (id) => {
      const presentation = latest.current;
      if (presentation?.id !== id || presentation.phase !== 'presenting') return;
      presentation.phase = 'shown';
      presentation.onShow?.();
      // Focus from the committed render after the host has handled the announcement.
      if (active.current === presentation) {
        setShownId(id);
      } else if (Platform.OS !== 'ios' && pending.current?.presentation === presentation) {
        const dismissal = pending.current;
        pending.current = undefined;
        finishOnFrame(dismissal);
      }
    },
    dismiss: (id) => {
      const dismissal = pending.current;
      if (dismissal?.presentation.id !== id) return;
      pending.current = undefined;
      if (dismissal.presentation.phase !== 'presenting') finish(dismissal);
      else if (latest.current === dismissal.presentation) latest.current = null;
    },
  };
}
