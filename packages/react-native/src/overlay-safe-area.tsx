import { SafeAreaView } from 'react-native';
import type { ViewProps } from 'react-native';

/** Core iOS insets without a native-module peer. Android modals use the OS window insets. */
export function OverlaySafeArea(props: ViewProps) {
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Both supported RN minors expose this core view. Its replacement requires an additional native peer.
  return <SafeAreaView {...props} />;
}
