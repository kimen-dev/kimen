import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

import { useComponentTheme } from './theme-context.js';

interface ChoiceProps {
  readonly role: 'checkbox' | 'radio' | 'switch';
  readonly label?: string | undefined;
  readonly hint?: string | undefined;
  readonly checked: boolean | 'mixed';
  readonly disabled: boolean;
  readonly minTarget: number;
  readonly gap: number;
  readonly labelStyle: TextStyle;
  readonly labelDetail?: ReactElement | undefined;
  readonly labelDetailGap?: number;
  readonly children: ReactNode;
  readonly copyAction?: ReactNode;
  readonly onActivate?: (() => void) | undefined;
  readonly indicator: (pressed: boolean, focused: boolean) => ReactNode;
}

export function FieldChoice({
  role,
  label,
  hint,
  checked,
  disabled,
  minTarget,
  gap,
  labelStyle,
  labelDetail,
  labelDetailGap,
  children,
  copyAction,
  onActivate,
  indicator,
}: ChoiceProps): ReactElement {
  const { tokens, direction } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const target = Math.max(tokens['ki-control-size-touch'], minTarget);
  const labelText =
    children != null && children !== '' && children !== false ? (
      <Text style={labelStyle}>{children}</Text>
    ) : null;

  function activate(): void {
    if (!disabled) onActivate?.();
  }

  const control = (
    <Pressable
      accessible
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPress={activate}
      onAccessibilityTap={activate}
      style={{
        direction,
        alignSelf: 'flex-start',
        minWidth: target,
        minHeight: target,
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap,
      }}
    >
      {({ pressed }) => (
        <>
          {indicator(pressed && !disabled, focused && !disabled)}
          {labelDetail ? (
            <View
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: labelDetailGap, flexShrink: 1 }}
            >
              {labelText}
              {labelDetail}
            </View>
          ) : (
            labelText
          )}
        </>
      )}
    </Pressable>
  );
  return copyAction ? (
    <View style={{ flexDirection: 'row', direction, alignItems: 'center', gap }}>
      {control}
      {copyAction}
    </View>
  ) : (
    control
  );
}
