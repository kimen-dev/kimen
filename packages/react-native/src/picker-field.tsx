import { useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode, RefObject } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { FormFocusRing } from './form-focus-ring.js';
import { FieldAffix, FieldMessage, fieldHint } from './field-ui.js';
import { defaultTextFieldAppearance } from './text-field-appearance.js';
import { useComponentTheme } from './theme-context.js';
import { singleLineInput } from './single-line-input.js';

interface PickerFieldProps {
  testID?: string | undefined;
  readonly label: string;
  readonly labelHidden?: boolean | undefined;
  readonly triggerLabel: string;
  readonly help?: string | undefined;
  readonly requiredInstruction?: string | undefined;
  readonly error?: string | undefined;
  readonly disabled: boolean;
  readonly expanded: boolean;
  readonly text: string;
  readonly glyph: 'calendar' | 'clock';
  readonly opener: RefObject<ComponentRef<typeof View> | null>;
  /** The bordered field row, which the picker panel opens against. */
  readonly shell: RefObject<ComponentRef<typeof View> | null>;
  readonly target: RefObject<ComponentRef<typeof View> | null>;
  readonly editor: RefObject<ComponentRef<typeof TextInput> | null>;
  readonly onLayout?: (() => void) | undefined;
  readonly onOpen: () => void;
  readonly onEdit: (value: string) => void;
  readonly onBlur: () => void;
  readonly start?: ReactNode;
}

export function PickerField({
  label,
  labelHidden,
  triggerLabel,
  help,
  requiredInstruction,
  error,
  disabled,
  expanded,
  text,
  glyph,
  opener,
  shell,
  target,
  editor,
  onLayout,
  onOpen,
  onEdit,
  onBlur,
  start,
  testID,
}: PickerFieldProps): ReactElement {
  const { tokens, typography, direction, boldText, density, fontScale } =
    useComponentTheme('ki-input');
  const [focused, setFocused] = useState(false);
  const [editing, setEditing] = useState(false);
  const state = disabled ? 'disabled' : error ? 'invalid' : editing ? 'focus' : 'rest';
  const paint = defaultTextFieldAppearance(tokens, 'ki-input', 'ki-input', state, editing);
  const date = glyph === 'calendar';
  const dateShell = date
    ? {
        borderRadius: tokens['ki-control-radius-track'],
        backgroundColor:
          tokens[disabled ? 'ki-surface-disabled-base-em' : 'ki-date-picker-field-bg'],
        borderStartWidth: tokens['ki-control-border-width'],
        borderEndWidth: tokens['ki-control-border-width'],
        borderTopWidth: tokens['ki-control-border-width'],
        borderBottomWidth: tokens['ki-control-border-width'],
        borderColor: tokens[disabled ? 'ki-outline-low-em' : 'ki-outline-control'],
      }
    : undefined;
  const targetSize = tokens['ki-control-size-touch'];
  const fontSize =
    density === 'touch'
      ? Math.max(typography['body-1'].fontSize, tokens['ki-input-font-size-touch'])
      : typography['body-1'].fontSize;
  const paddingBlock = tokens['ki-layout-spacing-xxs'];
  const radius = tokens['ki-control-radius-item'];
  const ink = tokens[disabled ? 'ki-input-disabled-fg' : 'ki-input-rest-fg'];
  const androidDisabled = disabled && Platform.OS === 'android';

  function activate() {
    if (!disabled && !expanded) onOpen();
  }

  return (
    <View
      testID={testID}
      ref={target}
      collapsable={false}
      onLayout={onLayout}
      style={{ direction, gap: tokens['ki-input-label-gap'] }}
    >
      {!labelHidden && (
        <Text
          accessible={false}
          importantForAccessibility="no"
          accessibilityState={disabled ? { disabled } : undefined}
          style={{
            ...typography['body-1'],
            color: tokens[`ki-input-${state}-label-fg`],
            fontWeight:
              tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-input-label-font-weight'],
          }}
        >
          {label}
        </Text>
      )}
      <View
        ref={shell}
        collapsable={false}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          ...paint.shell,
          ...dateShell,
          ...(state === 'invalid' && { borderColor: tokens['ki-text-danger-high-em'] }),
        }}
      >
        <FieldAffix>{start}</FieldAffix>
        <TextInput
          ref={editor}
          accessibilityLabel={label}
          accessibilityHint={fieldHint(requiredInstruction, error ?? help)}
          accessibilityState={{ disabled }}
          editable={!disabled}
          focusable={!disabled}
          value={text}
          onChangeText={onEdit}
          onFocus={() => {
            setEditing(true);
          }}
          onBlur={() => {
            setEditing(false);
            onBlur();
          }}
          submitBehavior="blurAndSubmit"
          style={{
            ...typography['body-1'],
            direction,
            writingDirection: direction,
            fontWeight:
              tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-input-font-weight'],
            color: date && !disabled ? tokens['ki-date-picker-field-fg'] : paint.ink,
            fontSize,
            flex: 1,
            minHeight: Math.max(
              targetSize,
              Math.max(fontSize, typography['body-1'].lineHeight) * fontScale + 2 * paddingBlock,
            ),
            minWidth: targetSize,
            paddingStart: tokens['ki-input-padding-inline'],
            paddingEnd: tokens['ki-input-padding-inline'],
            paddingVertical: tokens['ki-layout-spacing-xxs'],
            ...singleLineInput(),
          }}
        />
        <Pressable
          ref={opener}
          accessible={!androidDisabled}
          screenReaderFocusable={androidDisabled}
          importantForAccessibility="yes"
          accessibilityRole="button"
          accessibilityLabel={triggerLabel}
          accessibilityState={{ disabled, expanded }}
          disabled={disabled}
          focusable={!disabled}
          onPress={activate}
          onAccessibilityTap={Platform.OS === 'ios' ? activate : undefined}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          style={({ pressed }) => ({
            minHeight: tokens['ki-control-size-touch'],
            minWidth: tokens['ki-control-size-touch'],
            borderRadius: radius,
            borderWidth: tokens['ki-control-border-width'],
            borderColor: pressed && !disabled ? ink : tokens['ki-surface-transparent'],
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {focused && !disabled && <FormFocusRing radius={radius} tokens={tokens} />}
          <DecorativeGlyph
            name={glyph}
            size={tokens['ki-glyph-size-md']}
            ink={ink}
            strokeWidth={tokens['ki-glyph-stroke-width']}
          />
        </Pressable>
      </View>
      <FieldMessage help={help} error={error} />
    </View>
  );
}
