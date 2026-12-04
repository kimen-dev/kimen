import type { ReactNode, Ref } from 'react';
import { View } from 'react-native';
import type { AccessibilityState } from 'react-native';

import { CompositeAction } from './composite-action.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

interface MenuAnchorProps {
  accessibilityLabel: string;
  accessibilityState?: AccessibilityState;
  ref?: Ref<OverlayFocusTarget>;
  fill: string;
  ink: string;
  compact?: number;
  onFocus?: () => void;
  onBlur?: () => void;
  onAccessibilityTap: () => void;
  children: ReactNode;
}

/** Give KiMenu's anchor injection one real press target with a shared focus ring. */
export function MenuAnchor({
  accessibilityLabel,
  accessibilityState,
  ref,
  fill,
  ink,
  compact,
  onFocus,
  onBlur,
  onAccessibilityTap,
  children,
}: MenuAnchorProps) {
  return (
    <CompositeAction
      label={accessibilityLabel}
      accessibilityState={accessibilityState}
      controlRef={ref}
      paint={{ fill, ink }}
      onFocus={onFocus}
      onBlur={onBlur}
      onActivate={onAccessibilityTap}
      {...(compact === undefined ? {} : { style: { paddingHorizontal: compact } })}
    >
      {() => (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {children}
        </View>
      )}
    </CompositeAction>
  );
}

export function menuAnchorAction(): void {
  // OverlayTrigger replaces this opt-in with its guarded opening callback.
}
