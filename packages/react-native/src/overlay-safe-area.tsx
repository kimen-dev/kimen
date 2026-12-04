import { Platform, SafeAreaView, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { useThemeContext } from './theme-context.js';

/** Inset window overlays using the host's provider or the native iOS safe area. */
export function OverlaySafeArea({
  modal,
  skipBottomInset,
  style,
  ...props
}: ViewProps & { modal?: boolean; skipBottomInset?: boolean }) {
  const { safeAreaInsets } = useThemeContext();
  if (Platform.OS === 'ios' && !safeAreaInsets && !skipBottomInset) {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- The default iOS path keeps system insets in the supported RN versions without another native peer.
    return <SafeAreaView {...props} style={style} />;
  }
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
                paddingBottom: skipBottomInset ? undefined : insets.bottom,
                paddingStart: insets.start,
                paddingEnd: insets.end,
              },
            ]
          : style
      }
    />
  );
}
