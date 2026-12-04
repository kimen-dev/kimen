import { Platform, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { useThemeContext } from './theme-context.js';

/** Inset window overlays using the app's safe-area provider. */
export function OverlaySafeArea({ modal, style, ...props }: ViewProps & { modal?: boolean }) {
  const { safeAreaInsets } = useThemeContext();
  // Android Modal fits its own window to the system bars.
  const insets = modal && Platform.OS === 'android' ? undefined : safeAreaInsets;
  return (
    <View
      {...props}
      style={
        insets
          ? [
              style,
              {
                paddingTop: insets.top,
                paddingBottom: insets.bottom,
                paddingStart: insets.start,
                paddingEnd: insets.end,
              },
            ]
          : style
      }
    />
  );
}
