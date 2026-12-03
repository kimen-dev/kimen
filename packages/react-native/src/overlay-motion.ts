import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

import type { NativeBezier } from './generated/theme-types.js';

export type ObserveOverlayEntry = (opacity: Animated.Value) => {
  finish: () => void;
  cancel: () => void;
};

export function useOverlayMotion(
  open: boolean,
  reducedMotion: boolean,
  duration: number,
  easing: NativeBezier,
  observeEntry?: ObserveOverlayEntry,
): { opacity: Animated.Value; present: boolean } {
  const opacity = useRef(new Animated.Value(open && reducedMotion ? 1 : 0)).current;
  const [present, setPresent] = useState(open);

  useLayoutEffect(() => {
    if (reducedMotion) {
      opacity.setValue(open ? 1 : 0);
      setPresent(open);
      return;
    }
    if (open) setPresent(true);
    const observation = open ? observeEntry?.(opacity) : undefined;
    const animation = Animated.timing(opacity, {
      toValue: open ? 1 : 0,
      duration,
      easing: Easing.bezier(...easing),
      useNativeDriver: true,
      isInteraction: false,
    });
    let current = true;
    animation.start(({ finished }) => {
      if (!current || !finished) return;
      if (!open) setPresent(false);
      observation?.finish();
    });
    return () => {
      current = false;
      observation?.cancel();
      animation.stop();
    };
  }, [open, reducedMotion, duration, easing, opacity, observeEntry]);

  return { opacity, present: open || (!reducedMotion && present) };
}
