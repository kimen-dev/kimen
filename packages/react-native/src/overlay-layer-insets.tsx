import { useCallback, useState } from 'react';
import type { ComponentType, Dispatch, ReactNode, SetStateAction } from 'react';
import { Platform, SafeAreaView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { OverlaySafeArea } from './overlay-safe-area.js';
import { useThemeContext } from './theme-context.js';
import type { NativeSafeAreaInsets } from './theme-context.js';

export interface OverlayLayerProps {
  /** The host's or estimated insets, when the platform gives them as numbers. */
  provided: NativeSafeAreaInsets | null | undefined;
  portal: boolean;
  render: (insets: NativeSafeAreaInsets) => ReactNode;
}

/** Lays out a modal overlay's content; see OverlayModal's `layer`. */
export type OverlayLayer = ComponentType<OverlayLayerProps>;

const noInsets: NativeSafeAreaInsets = { top: 0, bottom: 0, start: 0, end: 0 };

const same = (a: NativeSafeAreaInsets | undefined, b: NativeSafeAreaInsets) =>
  a?.top === b.top && a.bottom === b.bottom && a.start === b.start && a.end === b.end;

/**
 * Measure UIKit's safe area as numbers. A full-window SafeAreaView pads its
 * child by the insets, so the child's frame gives each edge.
 */
function NativeInsetProbe({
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

/**
 * An edge-to-edge modal layer that hands the content the safe-area insets as
 * numbers. A centred or anchored surface pads the top and bottom so it centres
 * in the window and lines up with its trigger even where a side inset covers
 * part of the screen; a full-screen surface fills the window and pads its
 * content. Overlays that need it import it, so the rest keep a smaller layer
 * that stays inside the whole safe area.
 */
export function EdgeLayer({ provided, portal, render }: OverlayLayerProps) {
  const { direction } = useThemeContext().value;
  const measure = !provided && Platform.OS === 'ios';
  const [native, setNative] = useState<NativeSafeAreaInsets>();
  // UIKit gives a portal no measurable window, so it keeps the native safe area.
  if (portal && measure) {
    return (
      <OverlaySafeArea insets={provided} pointerEvents="box-none" style={{ flex: 1 }}>
        {render(noInsets)}
      </OverlaySafeArea>
    );
  }
  const insets = provided ?? native ?? noInsets;
  return (
    <>
      {measure && <NativeInsetProbe direction={direction} onInsets={setNative} />}
      <View pointerEvents="box-none" style={{ flex: 1 }}>
        {render(insets)}
      </View>
    </>
  );
}
