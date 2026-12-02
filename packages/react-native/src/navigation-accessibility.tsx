import type { ReactElement } from 'react';
import { Platform, View } from 'react-native';
import type { AccessibilityState, ViewProps } from 'react-native';

import { useComponentTheme } from './theme-context.js';

type FocusProps = Pick<
  ViewProps,
  'accessible' | 'focusable' | 'screenReaderFocusable' | 'importantForAccessibility'
>;

function readingFocus(): FocusProps {
  if (Platform.OS === 'android') {
    return {
      accessible: false,
      focusable: false,
      screenReaderFocusable: true,
      importantForAccessibility: 'yes',
    };
  }
  return { accessible: true, focusable: false };
}

export function disabledAndroidFocus(disabled: boolean): FocusProps {
  return disabled && Platform.OS === 'android' ? readingFocus() : {};
}

interface NavigationNameProps {
  readonly label: string;
  readonly role: 'group' | 'toolbar' | 'tabpanel' | 'listitem';
  readonly hint?: string | undefined;
  readonly state?: AccessibilityState | undefined;
}

/** Names the region on its own element so the region can keep its descendants accessible. */
export function NavigationName({ label, role, hint, state }: NavigationNameProps): ReactElement {
  const { tokens } = useComponentTheme();
  const edge = tokens['ki-layout-spacing-zero'];
  return (
    <View
      {...readingFocus()}
      role={Platform.OS === 'android' && role !== 'toolbar' ? undefined : role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={state}
      pointerEvents="none"
      style={{ position: 'absolute', top: edge, bottom: edge, start: edge, end: edge }}
    />
  );
}
