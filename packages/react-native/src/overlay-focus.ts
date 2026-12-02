import { useLayoutEffect, useRef } from 'react';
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
  moveFocus: boolean;
  openerRef?: OverlayOpenerRef | undefined;
  initialFocus?: (() => void) | undefined;
  restoreFocus?: (() => void) | undefined;
  onClosed?: (() => void) | undefined;
}

export function useOverlayFocus({
  present,
  moveFocus,
  openerRef,
  initialFocus,
  restoreFocus,
  onClosed,
}: OverlayFocusOptions): {
  target: OverlayOpenerRef;
  onShow: () => void;
  onDismiss: () => void;
} {
  const target = useRef<OverlayFocusTarget>(null);
  const showing = useRef(false);
  const session = useRef<{
    openerRef: OverlayOpenerRef | undefined;
    opener: OverlayFocusTarget | null | undefined;
  } | null>(null);
  const latest = useRef({ restoreFocus, onClosed });

  useLayoutEffect(() => {
    latest.current = { restoreFocus, onClosed };
  }, [restoreFocus, onClosed]);

  function finish() {
    const capture = session.current;
    if (showing.current || !capture) return;
    session.current = null;
    if (capture.openerRef?.current === capture.opener) focusOverlayTarget(capture.opener);
    latest.current.restoreFocus?.();
    latest.current.onClosed?.();
  }

  useLayoutEffect(() => {
    const wasShowing = showing.current;
    showing.current = present;
    if (present) {
      if (!wasShowing)
        session.current = {
          openerRef: moveFocus ? openerRef : undefined,
          opener: moveFocus ? openerRef?.current : undefined,
        };
      return;
    }
    if (!session.current || Platform.OS === 'ios') return;
    const frame = requestAnimationFrame(finish);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [present, moveFocus, openerRef]);

  return {
    target,
    onShow: () => {
      if (!moveFocus) return;
      if (initialFocus) initialFocus();
      else focusOverlayTarget(target.current);
    },
    onDismiss: finish,
  };
}
