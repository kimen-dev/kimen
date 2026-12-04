import { Platform } from 'react-native';
import type { ViewProps } from 'react-native';

import { passiveFocus } from './passive-focus.js';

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
  return {
    ...passiveFocus(Platform.OS, named ? 'graphic' : 'hidden'),
    accessibilityRole: named ? 'image' : undefined,
    accessibilityLabel: named ? label : undefined,
    accessibilityElementsHidden: !named,
  };
}
