import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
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
  const probe = useRef<ComponentRef<typeof View>>(null);
  const content = useRef<ComponentRef<typeof View>>(null);
  const frame = useRef<LayoutRectangle>(null);
  const measured = useRef(false);

  function report({ x, y, width, height }: LayoutRectangle, confirmed = false) {
    const outside = frame.current;
    if (!outside || width <= 0 || height <= 0) return;
    if (
      Math.round(x + width) > Math.round(outside.width) ||
      Math.round(y + height) > Math.round(outside.height)
    )
      return;
    const left = Math.max(0, x);
    const right = Math.max(0, outside.width - x - width);
    const top = Math.max(0, y);
    const bottom = Math.max(0, outside.height - y - height);
    // Fabric starts with zero padding. Only a native measurement initiated
    // by SafeAreaView's own layout can confirm an initial zero.
    if (!confirmed && !measured.current && left + right + top + bottom === 0) return;
    measured.current = true;
    onInsets({
      top,
      bottom,
      start: direction === 'rtl' ? right : left,
      end: direction === 'rtl' ? left : right,
    });
  }

  // The empty probe keeps automatic UIKit insets without parenting the overlay content.
  return (
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- The default path reads system insets without another native peer.
    <SafeAreaView
      ref={probe}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent: { layout } }) => {
        frame.current = layout;
        const surface = probe.current;
        if (!surface) return;
        content.current?.measureLayout(surface, (x, y, width, height) => {
          if (probe.current === surface && frame.current === layout)
            report({ x, y, width, height }, true);
        });
      }}
      style={StyleSheet.absoluteFill}
    >
      <View
        ref={content}
        collapsable={false}
        testID="kimen-system-inset-content"
        onLayout={({ nativeEvent }) => {
          report(nativeEvent.layout);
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
}: ViewProps & {
  insets?: NativeSafeAreaInsets | null | undefined;
  bottomInset?: number | undefined;
}) {
  const {
    safeAreaInsets,
    value: { direction },
  } = useThemeContext();
  const supplied = overrideInsets === undefined ? safeAreaInsets : overrideInsets;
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
