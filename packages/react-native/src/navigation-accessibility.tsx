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
  readonly role: 'group' | 'toolbar' | 'heading' | 'listitem';
  readonly hint?: string | undefined;
  readonly state?: AccessibilityState | undefined;
  readonly focusable?: boolean;
}

/** Names the region on its own element so the region can keep its descendants accessible. */
export function NavigationName({
  label,
  role,
  hint,
  state,
  focusable = false,
}: NavigationNameProps): ReactElement {
  const { tokens } = useComponentTheme();
  const edge = tokens['ki-layout-spacing-zero'];
  const heading = role === 'heading';
  return (
    <View
      {...readingFocus()}
      focusable={focusable}
      role={heading || (Platform.OS === 'android' && role !== 'toolbar') ? undefined : role}
      accessibilityRole={heading && Platform.OS === 'ios' ? 'header' : undefined}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={state}
      pointerEvents="none"
      style={{ position: 'absolute', top: edge, bottom: edge, start: edge, end: edge }}
    />
  );
}
