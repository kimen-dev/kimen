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

/** Request input focus and screen-reader focus through their separate native channels. */
export function focusOverlayControl(target: OverlayFocusTarget | null | undefined): void {
  target?.focus();
  focusOverlayTarget(target);
}

interface OverlayFocusOptions {
  present: boolean;
  moveFocus: boolean;
  nativeModal?: boolean;
  entryFocus?: 'accessibility' | 'control';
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
  moveFocus,
  nativeModal = true,
  entryFocus = 'control',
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
        focusOverlayControl(presentation.opener);
      restoreFocus?.();
      if (latest.current === presentation) onClosed?.();
    }
    // Completion belongs to this dismissal even when there is a newer presentation.
    onDismissed?.();
  }, []);

  useLayoutEffect(() => {
    if (present) {
      if (!active.current) {
        const opener = moveFocus ? openerRef : undefined;
        latest.current = active.current = { openerRef: opener, opener: opener?.current };
      }
      return;
    }
    if (!active.current) return;
    const dismissal = { presentation: active.current, restoreFocus, onClosed, onDismissed };
    active.current = null;
    if (nativeModal && Platform.OS === 'ios') {
      // The native Modal reports dismissals in order even if it is visible again.
      pending.current.push(dismissal);
      return;
    }
    const scheduled = frames.current;
    const frame = requestAnimationFrame(() => {
      scheduled.delete(frame);
      finish(dismissal);
    });
    scheduled.add(frame);
  }, [present, moveFocus, nativeModal, openerRef, restoreFocus, onClosed, onDismissed, finish]);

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
    else if (entryFocus === 'accessibility') focusOverlayTarget(target.current);
    else focusOverlayControl(target.current);
  }, [entryFocus, moveFocus, ready, initialFocus]);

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
