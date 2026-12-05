import { useLayoutEffect, useRef, useState } from 'react';
import { Dimensions, Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import type { LayoutRectangle, ViewProps } from 'react-native';

import type { NativeSafeAreaInsets } from './theme-context.js';
import { useThemeContext } from './theme-context.js';

function initialIOSInsets(): NativeSafeAreaInsets {
  const { width, height } = Dimensions.get('window');
  // Reserve room for the status bar, cutout and home indicator until UIKit lays out the probe.
  const cutoutClearance = 64;
  const inline = width > height ? cutoutClearance : 0;
  return { top: cutoutClearance, bottom: 34, start: inline, end: inline };
}

function SystemInsetProbe({
  direction,
  onInsets,
}: {
  direction: 'ltr' | 'rtl';
  onInsets: (insets: NativeSafeAreaInsets) => void;
}) {
  const [outside, setOutside] = useState<LayoutRectangle>();
  const [inside, setInside] = useState<LayoutRectangle>();
  const measured = useRef(false);
  useLayoutEffect(() => {
    if (!outside || !inside || inside.width <= 0 || inside.height <= 0) return;
    if (
      Math.round(inside.x + inside.width) > Math.round(outside.width) ||
      Math.round(inside.y + inside.height) > Math.round(outside.height)
    )
      return;
    const left = Math.max(0, inside.x);
    const right = Math.max(0, outside.width - inside.x - inside.width);
    const top = Math.max(0, inside.y);
    const bottom = Math.max(0, outside.height - inside.y - inside.height);
    // UIKit can report zero insets before the view is visible.
    if (!measured.current && !left && !right && !top && !bottom) return;
    measured.current = true;
    onInsets({
      top,
      bottom,
      start: direction === 'rtl' ? right : left,
      end: direction === 'rtl' ? left : right,
    });
  }, [direction, inside, onInsets, outside]);
  // The empty probe keeps automatic UIKit insets without parenting the overlay content.
  return (
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- The default path reads system insets without another native peer.
    <SafeAreaView
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent }) => {
        setOutside(nativeEvent.layout);
      }}
      style={StyleSheet.absoluteFill}
    >
      <View
        testID="kimen-system-inset-content"
        onLayout={({ nativeEvent }) => {
          setInside(nativeEvent.layout);
        }}
        style={{ flex: 1 }}
      />
    </SafeAreaView>
  );
}

/** Apply host or system insets without changing the native parent of the content. */
export function OverlaySafeArea({
  insets: overrideInsets,
  bottomInset,
  children,
  style,
  ...props
}: ViewProps & { insets?: NativeSafeAreaInsets | undefined; bottomInset?: number | undefined }) {
  const {
    safeAreaInsets,
    value: { direction },
  } = useThemeContext();
  const supplied = overrideInsets ?? safeAreaInsets;
  const ios = Platform.OS === 'ios';
  const [lastInsets, setLastInsets] = useState<NativeSafeAreaInsets>();
  useLayoutEffect(() => {
    // Keep the current clearance while a newly enabled UIKit probe takes its first measurement.
    if (ios && supplied) setLastInsets(supplied);
  }, [ios, supplied]);
  const insets = supplied ?? (ios ? (lastInsets ?? initialIOSInsets()) : undefined);
  const padding =
    insets || bottomInset !== undefined
      ? {
          paddingTop: insets?.top,
          paddingBottom: bottomInset ?? insets?.bottom,
          paddingStart: insets?.start,
          paddingEnd: insets?.end,
        }
      : undefined;
  return (
    <View {...props} style={[style, padding]}>
      {children}
      {ios && !supplied && <SystemInsetProbe direction={direction} onInsets={setLastInsets} />}
    </View>
  );
}
