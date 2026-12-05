import { Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import type { ViewProps } from 'react-native';

import type { NativeSafeAreaInsets } from './theme-context.js';
import { useThemeContext } from './theme-context.js';

/** Apply the current inset source without changing the content host. */
export function OverlaySafeArea({
  insets: overrideInsets,
  bottomInset,
  children,
  style,
  contentStyle,
  ...props
}: ViewProps & {
  insets?: NativeSafeAreaInsets | null | undefined;
  bottomInset?: number | undefined;
  contentStyle?: ViewProps['style'];
}) {
  const { safeAreaInsets } = useThemeContext();
  const insets = overrideInsets === undefined ? safeAreaInsets : overrideInsets;
  const padding =
    insets || bottomInset !== undefined
      ? {
          paddingTop: insets?.top,
          paddingBottom: bottomInset ?? insets?.bottom,
          paddingStart: insets?.start,
          paddingEnd: insets?.end,
        }
      : undefined;

  if (Platform.OS !== 'ios') {
    return (
      <View {...props} style={[style, contentStyle, padding]}>
        {children}
      </View>
    );
  }

  return (
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- UIKit supplies automatic insets without another native peer.
    <SafeAreaView
      pointerEvents="box-none"
      style={[style, !insets && bottomInset !== undefined && { bottom: bottomInset }]}
    >
      {/* A host snapshot is relative to the whole window, so span the native padding box. */}
      <View
        {...props}
        style={[insets ? StyleSheet.absoluteFill : { flex: 1 }, contentStyle, insets && padding]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
