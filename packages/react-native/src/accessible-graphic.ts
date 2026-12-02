import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

type GraphicProps = Pick<
  ViewProps,
  | 'accessible'
  | 'accessibilityRole'
  | 'accessibilityLabel'
  | 'accessibilityElementsHidden'
  | 'importantForAccessibility'
  | 'screenReaderFocusable'
  | 'focusable'
>;

/** Names a graphic for assistive technology while keeping hardware focus passive. */
export function accessibleGraphic(label: string | undefined): GraphicProps {
  const named = Boolean(label);
  const android = Platform.OS === 'android';
  return {
    // On Android, accessible also sets the view's hardware focus flag.
    accessible: named && !android,
    screenReaderFocusable: named && android,
    accessibilityRole: named ? 'image' : undefined,
    accessibilityLabel: named ? label : undefined,
    accessibilityElementsHidden: !named,
    importantForAccessibility: named ? 'yes' : 'no-hide-descendants',
    focusable: false,
  };
}
