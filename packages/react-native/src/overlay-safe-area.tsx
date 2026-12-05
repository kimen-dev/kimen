import { Platform, SafeAreaView, View } from 'react-native';
import type { ViewProps } from 'react-native';

import type { NativeSafeAreaInsets } from './theme-context.js';
import { useThemeContext } from './theme-context.js';

/** Inset window overlays using the host's provider or the native iOS safe area. */
export function OverlaySafeArea({
  insets: overrideInsets,
  skipBottomInset,
  style,
  ...props
}: ViewProps & { insets?: NativeSafeAreaInsets | undefined; skipBottomInset?: boolean }) {
  const { safeAreaInsets } = useThemeContext();
  const insets = overrideInsets ?? safeAreaInsets;
  if (Platform.OS === 'ios' && !insets && !skipBottomInset) {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- The default iOS path keeps system insets in the supported RN versions without another native peer.
    return <SafeAreaView {...props} style={style} />;
  }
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
