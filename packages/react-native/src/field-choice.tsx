import { useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';
import type { DirectionalFocus } from './directional-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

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
  readonly onActivate?: (() => void) | undefined;
  readonly onFocus?: (() => void) | undefined;
  readonly controlRef?: Ref<OverlayFocusTarget> | undefined;
  readonly navigation?: DirectionalFocus | undefined;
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
  onActivate,
  onFocus,
  controlRef,
  navigation,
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

  return (
    <Pressable
      ref={controlRef}
      {...navigation}
      accessible
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => {
        setFocused(true);
        if (!disabled) onFocus?.();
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
}
