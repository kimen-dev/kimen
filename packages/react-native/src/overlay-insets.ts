import { DeviceInfo, Dimensions, Platform, StatusBar, useWindowDimensions } from 'react-native';

import type { Frame } from './overlay-anchor.js';
import type { NativeSafeAreaInsets } from './theme-context.js';
import { useThemeContext } from './theme-context.js';

// Yoga resolves this extent against the padded container's content box.
export const fullUsableExtent = '100%';

export function insetWindow(
  window: Pick<Frame, 'width' | 'height'>,
  insets: NativeSafeAreaInsets | undefined,
  direction: 'ltr' | 'rtl',
): Frame {
  if (!insets) return { x: 0, y: 0, width: window.width, height: window.height };
  return {
    x: direction === 'ltr' ? insets.start : insets.end,
    y: insets.top,
    width: Math.max(0, window.width - insets.start - insets.end),
    height: Math.max(0, window.height - insets.top - insets.bottom),
  };
}

export function useOverlayInsets(): {
  window: ReturnType<typeof useWindowDimensions>;
  insets: NativeSafeAreaInsets | undefined;
  estimated: boolean;
} {
  const {
    safeAreaInsets,
    value: { tokens },
  } = useThemeContext();
  const window = useWindowDimensions();
  const edgeToEdge = Platform.OS === 'android' && DeviceInfo.getConstants().isEdgeToEdge === true;
  if (safeAreaInsets || !edgeToEdge) return { window, insets: safeAreaInsets, estimated: false };

  const screen = Dimensions.get('screen');
  // Android's standard bar sizes are a conservative floor when the window covers them.
  const navigationBar = tokens['ki-layout-spacing-14xl'];
  const inline = Math.max(
    window.width > window.height ? navigationBar : 0,
    screen.width - window.width,
  );
  return {
    window,
    insets: {
      top: Math.max(StatusBar.currentHeight ?? 0, tokens['ki-layout-spacing-7xl']),
      bottom: Math.max(navigationBar, screen.height - window.height),
      start: inline,
      end: inline,
    },
    estimated: true,
  };
}
