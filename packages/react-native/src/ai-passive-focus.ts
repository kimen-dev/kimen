import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

export function passiveAccessibility(): Pick<
  ViewProps,
  'accessible' | 'screenReaderFocusable' | 'importantForAccessibility' | 'focusable'
> {
  if (Platform.OS === 'android') {
    // Android maps accessible to hardware focus. The reader has a separate flag.
    return { screenReaderFocusable: true, importantForAccessibility: 'yes', focusable: false };
  }
  return { accessible: Platform.OS === 'ios', focusable: false };
}
