import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

import type { NativeBezier } from './generated/theme-types.js';

export function useOverlayMotion(
  open: boolean,
  reducedMotion: boolean,
  duration: number,
  easing: NativeBezier,
  opaqueEntry = false,
): { opacity: Animated.Value; present: boolean; exitOpacity: Animated.Value | undefined } {
  const opacity = useRef(new Animated.Value(open && reducedMotion ? 1 : 0)).current;
  const [exitOpacity] = useState(() => (opaqueEntry ? new Animated.Value(1) : undefined));
  const [present, setPresent] = useState(open);

  useLayoutEffect(() => {
    if (open) exitOpacity?.setValue(1);
    if (reducedMotion) {
      opacity.setValue(open ? 1 : 0);
      setPresent(open);
      return;
    }
    if (open) setPresent(true);
    const config = {
      toValue: open ? 1 : 0,
      duration,
      easing: Easing.bezier(...easing),
      useNativeDriver: true,
      isInteraction: false,
    };
    // Travel and opacity start from different values if entry was interrupted.
    const fade = !open && exitOpacity ? Animated.timing(exitOpacity, config) : undefined;
    const animation = Animated.timing(opacity, config);
    fade?.start();
    let current = true;
    animation.start(({ finished }) => {
      if (current && finished && !open) setPresent(false);
    });
    return () => {
      current = false;
      animation.stop();
      fade?.stop();
    };
  }, [open, reducedMotion, duration, easing, opacity, exitOpacity]);

  return {
    opacity,
    present: open || (!reducedMotion && present),
    exitOpacity: open || reducedMotion ? undefined : exitOpacity,
  };
}
