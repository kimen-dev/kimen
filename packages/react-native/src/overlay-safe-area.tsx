import { useLayoutEffect, useState } from 'react';
import { Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import type { LayoutRectangle, ViewProps } from 'react-native';

import type { NativeSafeAreaInsets } from './theme-context.js';
import { useThemeContext } from './theme-context.js';

function SystemInsetProbe({
  direction,
  onInsets,
}: {
  direction: 'ltr' | 'rtl';
  onInsets: (insets: NativeSafeAreaInsets) => void;
}) {
  const [outside, setOutside] = useState<LayoutRectangle>();
  const [inside, setInside] = useState<LayoutRectangle>();
  useLayoutEffect(() => {
    if (!outside || !inside) return;
    const left = Math.max(0, inside.x);
    const right = Math.max(0, outside.width - inside.x - inside.width);
    onInsets({
      top: Math.max(0, inside.y),
      bottom: Math.max(0, outside.height - inside.y - inside.height),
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
  const insets = supplied ?? (ios ? lastInsets : undefined);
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
