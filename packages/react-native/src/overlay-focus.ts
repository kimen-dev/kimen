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

/** TextInput exposes isFocused publicly. Stock React Native gates focus() on generic views. */
export function focusOverlayField(target: OverlayFocusTarget | null | undefined): void {
  if (target && 'isFocused' in target && typeof target.isFocused === 'function') target.focus();
  focusOverlayTarget(target);
}

export interface OverlayFocusRestoration {
  openingId: number;
  restoreFocus: (() => void) | undefined;
  shouldRestore?: () => boolean;
}

export interface OverlayFocusOptions {
  present: boolean;
  moveFocus: boolean;
  nativeModal?: boolean;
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
  phase: 'presenting' | 'shown';
  enter: () => void;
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
  nativeModal = true,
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
  const active = useRef<Presentation | null>(null);
  const latest = useRef<Presentation | null>(null);
  const pending = useRef(new Map<number, Dismissal>());
  const frames = useRef(new Set<number>());

  const finish = useCallback((dismissal: Dismissal) => {
    const { presentation, restoreFocus, onClosed, onDismissed, onSettled, shouldRestore } =
      dismissal;
    try {
      if (latest.current === presentation && (shouldRestore?.() ?? true)) {
        if (presentation.openerRef?.current === presentation.opener)
          focusOverlayField(presentation.opener);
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

  const enter = useCallback(() => {
    if (!moveFocus || !ready) return;
    if (initialFocus) initialFocus();
    else focusOverlayTarget(target.current);
  }, [moveFocus, ready, initialFocus]);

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
      if ((nativeModal && Platform.OS === 'ios') || previous.phase === 'presenting') {
        pending.current.set(previous.id, dismissal);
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
      if (latest.current?.phase === 'presenting') pending.current.delete(latest.current.id);
      const opener = moveFocus ? openerRef : undefined;
      const presentation: Presentation = {
        id: presentationId,
        openerRef: opener,
        opener: opener?.current,
        phase: 'presenting',
        enter,
        onShow,
      };
      latest.current = active.current = presentation;
    }
    const presentation = active.current;
    presentation.enter = enter;
    presentation.onShow = onShow;
  }, [
    present,
    presentationId,
    moveFocus,
    nativeModal,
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
      pending.current.clear();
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
      if (active.current === presentation) presentation.enter();
      if (latest.current !== presentation) return;
      presentation.onShow?.();
      const dismissal = pending.current.get(id);
      if ((!nativeModal || Platform.OS !== 'ios') && dismissal) {
        pending.current.delete(id);
        finishOnFrame(dismissal);
      }
    },
    dismiss: (id) => {
      const dismissal = pending.current.get(id);
      if (!dismissal) return;
      pending.current.delete(id);
      if (dismissal.presentation.phase !== 'presenting') finish(dismissal);
      else if (latest.current === dismissal.presentation) latest.current = null;
    },
  };
}
