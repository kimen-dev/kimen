import { useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Platform, Pressable, Text } from 'react-native';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { FormFocusRing } from './form-focus-ring.js';
import { useComponentTheme } from './theme-context.js';

interface PickerChoiceProps {
  readonly label: string;
  readonly name?: string;
  readonly fallbackName?: string;
  readonly role?: 'button' | 'option';
  readonly selected?: boolean;
  readonly filled?: boolean;
  readonly disabled?: boolean;
  readonly selectedFill?: string;
  readonly selectedInk?: string;
  readonly disabledInk?: string;
  readonly onSelect: () => void;
  readonly target?: Ref<OverlayFocusTarget>;
  readonly mark?: ReactNode;
  readonly appointmentWidth?: number;
}

export function PickerChoice({
  label,
  name,
  fallbackName,
  role = 'button',
  selected = false,
  filled = selected,
  disabled = false,
  selectedFill,
  selectedInk,
  disabledInk,
  onSelect,
  target,
  mark,
  appointmentWidth,
}: PickerChoiceProps): ReactElement {
  const { tokens, typography, direction, boldText } = useComponentTheme();
  const [focused, setFocused] = useState(false);
  const appointment = appointmentWidth !== undefined;
  const radius = appointment
    ? tokens[selected ? 'ki-button-toggle-selected-radius' : 'ki-button-sm-radius']
    : tokens['ki-control-radius-item'];
  const androidDisabled = disabled && Platform.OS === 'android';
  const ink = disabled
    ? (disabledInk ?? tokens['ki-text-base-em'])
    : filled
      ? (selectedInk ?? tokens['ki-text-primary-on-primary'])
      : tokens[appointment ? 'ki-button-outline-rest-fg' : 'ki-text-high-em'];
  function activate() {
    if (!disabled) onSelect();
  }

  return (
    <Pressable
      ref={target}
      accessible={!androidDisabled}
      screenReaderFocusable={androidDisabled}
      importantForAccessibility="yes"
      accessibilityRole={role}
      accessibilityLabel={name ?? (label.trim() ? undefined : fallbackName)}
      accessibilityState={{ disabled, selected }}
      focusable={!disabled}
      disabled={disabled}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onAccessibilityTap={Platform.OS === 'ios' ? activate : undefined}
      onPress={activate}
      style={({ pressed }) => ({
        direction,
        flexDirection: 'row',
        flexWrap: appointment ? 'nowrap' : 'wrap',
        width: appointmentWidth,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: appointment ? 0 : 1,
        gap: tokens['ki-layout-spacing-xs'],
        minHeight: tokens['ki-control-size-touch'],
        minWidth: tokens['ki-control-size-touch'],
        paddingStart: tokens['ki-layout-spacing-sm'],
        paddingEnd: tokens['ki-layout-spacing-sm'],
        borderRadius: radius,
        backgroundColor: filled
          ? (selectedFill ?? tokens['ki-surface-primary-med-em'])
          : tokens['ki-surface-transparent'],
        ...(appointment && {
          backgroundColor:
            tokens[
              disabled
                ? 'ki-button-secondary-neutral-disabled-bg'
                : filled
                  ? 'ki-button-outline-selected-bg'
                  : 'ki-button-outline-rest-bg'
            ],
        }),
        borderWidth: tokens['ki-control-border-width'],
        borderColor:
          pressed && !disabled
            ? ink
            : appointment
              ? tokens[
                  disabled
                    ? 'ki-button-secondary-neutral-disabled-border'
                    : filled
                      ? 'ki-button-outline-selected-border'
                      : 'ki-button-outline-rest-border'
                ]
              : tokens['ki-surface-transparent'],
      })}
    >
      {focused && !disabled && <FormFocusRing radius={radius} tokens={tokens} />}
      <Text
        style={{
          ...typography['body-1'],
          color: ink,
          flexShrink: 1,
          textDecorationLine: appointment && disabled ? 'line-through' : undefined,
          textAlign: appointment ? 'center' : undefined,
          fontWeight: boldText ? tokens['ki-typography-weight-body-bold'] : undefined,
        }}
      >
        {label}
      </Text>
      {mark}
    </Pressable>
  );
}
