import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Platform, SafeAreaView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { LayoutRectangle, ViewProps } from 'react-native';

import type { NativeSafeAreaInsets } from './theme-context.js';
import { useThemeContext } from './theme-context.js';

function initialIOSInsets(landscape: boolean): NativeSafeAreaInsets {
  // Reserve room for the status bar, cutout and home indicator until UIKit lays out the probe.
  const cutoutClearance = 64;
  const inline = landscape ? cutoutClearance : 0;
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
  const [confirmZero, setConfirmZero] = useState(false);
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
    if (!measured.current && !confirmZero && left + right + top + bottom === 0) {
      // Fabric starts with zero padding. Measure a fresh leaf after native layout
      // so a true zero can be confirmed even when the safe area never changes.
      setConfirmZero(true);
      setInside(undefined);
      return;
    }
    measured.current = true;
    onInsets({
      top,
      bottom,
      start: direction === 'rtl' ? right : left,
      end: direction === 'rtl' ? left : right,
    });
  }, [confirmZero, direction, inside, onInsets, outside]);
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
        key={confirmZero ? 'confirmation' : 'initial'}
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
  const { width, height } = useWindowDimensions();
  const viewport = `${String(width)}:${String(height)}:${direction}`;
  const [last, setLast] = useState<{ viewport: string; insets: NativeSafeAreaInsets }>();
  const recordInsets = useCallback(
    (insets: NativeSafeAreaInsets) => {
      setLast({ viewport, insets });
    },
    [viewport],
  );
  useLayoutEffect(() => {
    // Keep the current clearance while a newly enabled UIKit probe takes its first measurement.
    if (ios && supplied) recordInsets(supplied);
  }, [ios, recordInsets, supplied]);
  const insets =
    supplied ??
    (ios
      ? last?.viewport === viewport
        ? last.insets
        : initialIOSInsets(width > height)
      : undefined);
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
      {ios && !supplied && (
        <SystemInsetProbe key={viewport} direction={direction} onInsets={recordInsets} />
      )}
    </View>
  );
}
