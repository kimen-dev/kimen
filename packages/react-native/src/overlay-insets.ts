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

// AOSP bar dimensions in dp. Display geometry is independent of the app theme.
const androidStatusBar = 24;
const androidNavigationBar = 48;

export function useOverlayInsets(): {
  window: ReturnType<typeof useWindowDimensions>;
  insets: NativeSafeAreaInsets | undefined;
  estimated: boolean;
} {
  const { safeAreaInsets } = useThemeContext();
  const window = useWindowDimensions();
  const edgeToEdge = Platform.OS === 'android' && DeviceInfo.getConstants().isEdgeToEdge === true;
  if (safeAreaInsets || !edgeToEdge) return { window, insets: safeAreaInsets, estimated: false };

  const screen = Dimensions.get('screen');
  const inline = Math.max(
    window.width > window.height ? androidNavigationBar : 0,
    screen.width - window.width,
  );
  return {
    window,
    insets: {
      top: Math.max(StatusBar.currentHeight ?? 0, androidStatusBar),
      bottom: Math.max(androidNavigationBar, screen.height - window.height),
      start: inline,
      end: inline,
    },
    estimated: true,
  };
}
