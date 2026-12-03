import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Platform, Pressable } from 'react-native';
import type { AccessibilityState, Role, ViewStyle } from 'react-native';
import { FormFocusRing } from './form-focus-ring.js';
import { useComponentTheme } from './theme-context.js';

interface DataActionProps {
  readonly label?: string | undefined;
  readonly role?: Role;
  readonly value?: string | undefined;
  readonly state?: AccessibilityState | undefined;
  readonly onActivate: () => void;
  readonly style?: ViewStyle | undefined;
  readonly children: ReactNode;
}

/** One focusable surface for touch and device accessibility activation. */
export function DataAction({
  label,
  role = 'button',
  state,
  value,
  onActivate,
  style,
  children,
}: DataActionProps): ReactElement {
  const { tokens } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const target = tokens['ki-control-size-touch'];
  const radius = tokens['ki-control-radius-item'];
  const disabled = state?.disabled === true;
  const androidDisabled = disabled && Platform.OS === 'android';

  function activate() {
    if (!disabled) onActivate();
  }

  return (
    <Pressable
      accessible={!androidDisabled}
      screenReaderFocusable={androidDisabled}
      importantForAccessibility="yes"
      role={role}
      focusable={!disabled}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={state}
      accessibilityValue={value === undefined ? undefined : { text: value }}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPress={activate}
      onAccessibilityTap={Platform.OS === 'ios' ? activate : undefined}
      style={({ pressed }) => ({
        ...style,
        alignItems: 'center',
        flexDirection: 'row',
        gap: tokens['ki-layout-spacing-xs'],
        minHeight: target,
        minWidth: target,
        borderRadius: radius,
        borderWidth: tokens['ki-control-border-width'],
        borderColor:
          pressed && !disabled ? tokens['ki-text-high-em'] : tokens['ki-surface-transparent'],
      })}
    >
      {focused && !disabled && <FormFocusRing radius={radius} tokens={tokens} />}
      {children}
    </Pressable>
  );
}
