import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { SafeAreaView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import type { NativeSafeAreaInsets } from './theme-context.js';

/**
 * Which safe-area edges an overlay layer pads. `all` keeps every overlay
 * inside the safe area. `block` pads only the top and bottom, so a centred
 * surface centres in the window and an anchored panel lines up with the field
 * that opened it, even where a side inset covers part of the screen. `none`
 * leaves the layer edge to edge for a surface that fills it and pads its own
 * content with the insets it receives.
 */
export type OverlayEdges = 'all' | 'block' | 'none';

export const noInsets: NativeSafeAreaInsets = { top: 0, bottom: 0, start: 0, end: 0 };

const same = (a: NativeSafeAreaInsets | undefined, b: NativeSafeAreaInsets) =>
  a?.top === b.top && a.bottom === b.bottom && a.start === b.start && a.end === b.end;

/**
 * Measure UIKit's safe area as numbers. A full-window SafeAreaView pads its
 * child by the insets, so the child's frame gives each edge.
 */
export function NativeInsetProbe({
  direction,
  onInsets,
}: {
  direction: 'ltr' | 'rtl';
  onInsets: Dispatch<SetStateAction<NativeSafeAreaInsets | undefined>>;
}) {
  const window = useWindowDimensions();
  const measure = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      const { x, y, width, height } = layout;
      if (![x, y, width, height].every(Number.isFinite)) return;
      const left = Math.max(0, x);
      const right = Math.max(0, window.width - x - width);
      const next = {
        top: Math.max(0, y),
        bottom: Math.max(0, window.height - y - height),
        start: direction === 'rtl' ? right : left,
        end: direction === 'rtl' ? left : right,
      };
      onInsets((previous) => (same(previous, next) ? previous : next));
    },
    [direction, onInsets, window.height, window.width],
  );
  return (
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- UIKit reports its insets only through a native safe-area view.
    <SafeAreaView
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <View style={{ flex: 1 }} onLayout={measure} />
    </SafeAreaView>
  );
}
