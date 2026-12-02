import { useLayoutEffect, useRef } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { AccessibilityInfo, Platform, TextInput } from 'react-native';
import type { View } from 'react-native';

export type OverlayFocusTarget = ComponentRef<typeof View>;

export function focusOverlayTarget(target: OverlayFocusTarget | null | undefined): void {
  if (!target) return;
  target.focus();
  AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}

export function useOverlayFocus(
  present: boolean,
  moveFocus: boolean,
  initialFocus?: () => void,
  restoreFocus?: () => void,
): {
  target: RefObject<OverlayFocusTarget | null>;
  onShow: () => void;
  onDismiss: () => void;
} {
  const target = useRef<OverlayFocusTarget>(null);
  const restore = useRef<(() => void) | null>(null);
  const shown = useRef(false);

  function finish() {
    const callback = restore.current;
    restore.current = null;
    callback?.();
  }

  useLayoutEffect(() => {
    shown.current = present;
    if (present && moveFocus) {
      const input = TextInput.State.currentlyFocusedInput();
      restore.current =
        restoreFocus ??
        (() => {
          focusOverlayTarget(input);
        });
      return;
    }
    if (!present && Platform.OS !== 'ios') {
      const frame = requestAnimationFrame(finish);
      return () => {
        cancelAnimationFrame(frame);
      };
    }
  }, [present, moveFocus, restoreFocus]);

  return {
    target,
    onShow: () => {
      if (!moveFocus) return;
      if (initialFocus) initialFocus();
      else focusOverlayTarget(target.current);
    },
    onDismiss: () => {
      if (!shown.current) finish();
    },
  };
}
