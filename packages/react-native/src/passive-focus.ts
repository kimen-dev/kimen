import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

export type PassiveFocusProps = Pick<
  ViewProps,
  'accessible' | 'focusable' | 'screenReaderFocusable' | 'importantForAccessibility'
>;

type Surface = 'named' | 'row' | 'field' | 'graphic' | 'hidden';

/** Keep passive surfaces out of hardware traversal while preserving their reading semantics. */
export function passiveFocus(platform: string, surface: Surface): PassiveFocusProps {
  const android = platform === 'android';
  const hidden = surface === 'hidden';
  const graphic = surface === 'graphic' || hidden;
  const field = surface === 'field';
  // Android sets hardware focus through accessible. TalkBack uses a separate flag.
  return {
    focusable: false,
    ...(surface === 'row' && android
      ? {}
      : { accessible: surface === 'row' ? platform === 'ios' : !android && !hidden }),
    ...(graphic || (android && !field) ? { screenReaderFocusable: android && !hidden } : {}),
    ...(android || graphic || field
      ? { importantForAccessibility: hidden ? 'no-hide-descendants' : 'yes' }
      : {}),
  };
}

export function passiveAccessibility(): PassiveFocusProps {
  return passiveFocus(Platform.OS, 'row');
}
