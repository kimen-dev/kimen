import '#kimen-glyph/x';
import { useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { Platform, Pressable, Text } from 'react-native';
import type { ViewStyle } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { FormFocusRing } from './form-focus-ring.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

type ChipTheme = ReturnType<typeof useComponentTheme>;

export function chipPaint(
  { tokens }: ChipTheme,
  small: boolean,
  selected: boolean,
  disabled: boolean,
): ViewStyle {
  return {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: tokens['ki-chip-gap'],
    paddingInline: tokens[small ? 'ki-chip-inset-sm' : 'ki-chip-inset'],
    borderWidth: tokens['ki-chip-border-width'],
    borderRadius: tokens[selected ? 'ki-chip-selected-radius' : 'ki-chip-radius'],
    borderColor:
      tokens[
        disabled
          ? 'ki-chip-disabled-border'
          : selected
            ? 'ki-chip-selected-border'
            : 'ki-chip-border'
      ],
    minHeight: tokens['ki-control-size-touch'],
  };
}

export function chipLabel(
  { tokens, boldText }: ChipTheme,
  small: boolean,
  color: string,
  children: ReactNode,
) {
  return (
    <Text
      style={{
        color,
        flexShrink: 1,
        fontFamily: tokens['ki-chip-font-family'],
        fontSize: tokens[small ? 'ki-chip-font-size-sm' : 'ki-chip-font-size'],
        lineHeight: tokens[small ? 'ki-chip-line-height-sm' : 'ki-chip-line-height'],
        fontWeight: boldText
          ? tokens['ki-typography-weight-body-bold']
          : tokens['ki-chip-font-weight'],
      }}
    >
      {children}
    </Text>
  );
}

export function ChipRemove({
  actionRef,
  label,
  disabled = false,
  onRemove,
}: {
  actionRef?: Ref<OverlayFocusTarget> | undefined;
  label: string;
  disabled?: boolean;
  onRemove: () => void;
}) {
  const { tokens } = useComponentTheme('ki-chip');
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      ref={actionRef}
      accessible={Platform.OS !== 'android' || !disabled}
      screenReaderFocusable={disabled && Platform.OS === 'android'}
      importantForAccessibility="yes"
      focusable={!disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onRemove}
      onAccessibilityTap={onRemove}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      style={({ pressed }) => ({
        minWidth: tokens['ki-control-size-touch'],
        minHeight: tokens['ki-control-size-touch'],
        borderRadius: tokens['ki-chip-radius'],
        backgroundColor: tokens[pressed ? 'ki-chip-pressed-bg' : 'ki-chip-remove-bg'],
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      {({ pressed }) => (
        <>
          <DecorativeGlyph
            name="x"
            size={tokens['ki-chip-icon-size']}
            strokeWidth={tokens['ki-control-border-width']}
            ink={
              tokens[
                disabled
                  ? 'ki-chip-disabled-ink'
                  : pressed
                    ? 'ki-chip-pressed-fg'
                    : 'ki-chip-remove-fg'
              ]
            }
          />
          {focused && !disabled && (
            <FormFocusRing tokens={tokens} radius={tokens['ki-chip-radius']} />
          )}
        </>
      )}
    </Pressable>
  );
}
