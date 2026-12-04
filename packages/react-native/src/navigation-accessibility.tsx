import type { ReactElement } from 'react';
import { Platform, View } from 'react-native';
import type { AccessibilityState } from 'react-native';

import { useComponentTheme } from './theme-context.js';

import { passiveFocus } from './passive-focus.js';
import type { PassiveFocusProps } from './passive-focus.js';

export function disabledAndroidFocus(disabled: boolean): PassiveFocusProps {
  return disabled && Platform.OS === 'android' ? passiveFocus(Platform.OS, 'named') : {};
}

interface NavigationNameProps {
  readonly label: string;
  readonly role: 'group' | 'toolbar' | 'heading' | 'listitem';
  readonly hint?: string | undefined;
  readonly state?: AccessibilityState | undefined;
}

/** Names the region on its own element so the region can keep its descendants accessible. */
export function NavigationName({ label, role, hint, state }: NavigationNameProps): ReactElement {
  const { tokens } = useComponentTheme();
  const edge = tokens['ki-layout-spacing-zero'];
  const heading = role === 'heading';
  return (
    <View
      {...passiveFocus(Platform.OS, 'named')}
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
