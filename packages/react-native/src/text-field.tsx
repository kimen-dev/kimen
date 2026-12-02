import { countText, fieldCountAnnouncement, normalizeLengthLimit } from '#kimen-shared/field-count';
import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';

import { useAnnouncement } from './activity.js';
import { FieldAffix, fieldHint, FieldMessage, fieldName, useFieldError } from './field-ui.js';
import { useComponentTheme } from './theme-context.js';

type FieldTag = 'ki-input' | 'ki-textarea';
type FieldSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
type Keyboard = NonNullable<TextInputProps['keyboardType']>;
type Autocomplete = NonNullable<TextInputProps['autoComplete']>;

const autocompleteOptions = new Set<Autocomplete>([
  'additional-name',
  'address-line1',
  'address-line2',
  'birthdate-day',
  'birthdate-month',
  'birthdate-year',
  'cc-csc',
  'cc-exp',
  'cc-exp-month',
  'cc-exp-year',
  'cc-family-name',
  'cc-given-name',
  'cc-name',
  'cc-number',
  'country',
  'current-password',
  'email',
  'family-name',
  'given-name',
  'honorific-prefix',
  'name',
  'new-password',
  'nickname',
  'off',
  'one-time-code',
  'organization',
  'postal-code',
  'street-address',
  'tel',
  'tel-country-code',
  'tel-national',
  'url',
  'username',
]);

function autocomplete(value: string | undefined): Autocomplete | undefined {
  const candidate = value?.trim().toLowerCase().split(/\s+/u).at(-1) as Autocomplete | undefined;
  return candidate && autocompleteOptions.has(candidate) ? candidate : undefined;
}

interface TextFieldProps {
  readonly tag: FieldTag;
  readonly label: string;
  readonly labelHidden?: boolean;
  readonly labelHint?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly value: string;
  readonly valueProvided: boolean;
  readonly size: FieldSize;
  readonly appearance?: 'default' | 'filled' | 'outlined' | undefined;
  readonly readonly: boolean;
  readonly required: boolean;
  readonly requiredInstruction: string | undefined;
  readonly disabled: boolean;
  readonly helpText?: string | undefined;
  readonly errorText?: string | undefined;
  readonly customError?: string | undefined;
  readonly maxlength?: number | undefined;
  readonly minlength?: number | undefined;
  readonly maxlengthErrorText?: string | undefined;
  readonly showCount: boolean;
  readonly rows?: number;
  readonly autocomplete?: string | undefined;
  readonly keyboardType?: Keyboard;
  readonly secureTextEntry?: boolean;
  readonly search?: boolean;
  readonly onInput?: ((detail: { value: string }) => void) | undefined;
  readonly onChange?: ((detail: { value: string }) => void) | undefined;
  readonly start?: ReactNode;
  readonly end?: ReactNode;
  readonly action?: ReactNode;
}

export function TextField(options: TextFieldProps): ReactElement {
  const { tag, value, disabled } = options;
  const theme = useComponentTheme(tag);
  const { tokens, direction, boldText } = theme;
  const controlled = options.valueProvided ? value : undefined;
  const [previous, setPrevious] = useState(controlled);
  const [local, setLocal] = useState(value);
  const [editSession, setEditSession] = useState<{ start: string; text: string }>();
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [announcement, setAnnouncement] = useState<string>();
  const custom = useFieldError(options.customError);
  if (previous !== controlled) {
    setPrevious(controlled);
    if (controlled === undefined) setLocal(previous ?? value);
    // A live callback echo keeps the edit's original baseline. A new owner
    // or an unrelated host write replaces the draft without committing it.
    if (previous === undefined || controlled !== editSession?.text) setEditSession(undefined);
  }
  const settled = controlled ?? local;
  const draft = editSession?.text ?? settled;
  useAnnouncement(announcement);
  const editable = !disabled && !options.readonly;
  const multiline = options.rows !== undefined;
  const max = normalizeLengthLimit(options.maxlength);
  const min = normalizeLengthLimit(options.minlength);
  const over = max !== undefined && draft.length > max;
  const missing = options.required && draft.length === 0;
  const short = min !== undefined && draft.length > 0 && draft.length < min;
  const validation = editable
    ? over
      ? (fieldHint(options.maxlengthErrorText) ?? options.errorText)
      : touched && (missing || short)
        ? options.errorText
        : undefined
    : undefined;
  const error = disabled ? undefined : (custom.error ?? validation?.trim());
  const state = disabled
    ? 'disabled'
    : error
      ? 'invalid'
      : options.readonly
        ? 'readonly'
        : focused
          ? 'focus'
          : 'rest';
  const size =
    options.size === 'xs' || options.size === 'sm' || options.size === 'lg' || options.size === 'xl'
      ? options.size
      : undefined;
  const metric = size ? (`${tag}-${size}` as const) : tag;
  const lineHeight = tokens[`${metric}-line-height`];
  const paddingBlock = multiline
    ? tokens[size ? (`ki-textarea-${size}-padding-block` as const) : 'ki-textarea-padding-block']
    : tokens['ki-layout-spacing-xxs'];
  const minControl = Math.max(tokens['ki-control-size-touch'], tokens[`${tag}-min-target`]);
  const minHeight = multiline
    ? minControl
    : Math.max(minControl, tokens[size ? (`ki-input-${size}-height` as const) : 'ki-input-height']);
  const borderState = state === 'focus' ? 'rest' : state;
  const border = tokens[`${tag}-${borderState}-border`];
  const filled = options.appearance === 'filled' && theme.theme === 'material3';
  const outlined = options.appearance === 'outlined' && theme.theme === 'material3';
  const fill =
    state === 'rest' && filled
      ? tag === 'ki-input'
        ? tokens['ki-input-filled-bg']
        : tokens['ki-surface-s2']
      : state === 'rest' && outlined
        ? tokens['ki-surface-s0']
        : tokens[`${tag}-${state}-bg`];
  const inlineBorder =
    filled && !error
      ? tokens['ki-layout-spacing-zero']
      : tokens[`${tag}-border-inline-start-width`];
  const baseRadius = tokens[`${metric}-radius`];
  const inputRadius =
    options.appearance === 'filled'
      ? tokens[size ? (`ki-input-${size}-filled-radius` as const) : 'ki-input-filled-radius']
      : tokens[size ? (`ki-input-${size}-outlined-radius` as const) : 'ki-input-outlined-radius'];
  const radius =
    tag === 'ki-input' && options.appearance && options.appearance !== 'default'
      ? inputRadius
      : baseRadius;
  const count = options.showCount && max !== undefined ? countText(draft.length, max) : undefined;

  function edit(next: string): void {
    if (!editable || next === draft) return;
    custom.withdraw();
    setEditSession({ start: editSession?.start ?? settled, text: next });
    if (options.showCount) {
      const update = fieldCountAnnouncement(draft.length, next.length, max);
      if (update !== undefined) setAnnouncement(update);
    }
    options.onInput?.({ value: next });
  }

  function commit(): void {
    setFocused(false);
    if (!editable) return;
    setTouched(true);
    if (!editSession) return;
    setEditSession(undefined);
    if (controlled === undefined) setLocal(draft);
    if (draft !== editSession.start) options.onChange?.({ value: draft });
  }

  return (
    <View style={{ direction, gap: tokens[`${tag}-label-gap`] }}>
      {!options.labelHidden && (
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens[`${tag}-label-hint-gap`] }}
        >
          <Text
            style={{
              ...theme.typography['body-1'],
              fontSize: tokens[`${metric}-label-font-size`],
              lineHeight: tokens[`${metric}-label-line-height`],
              fontWeight: boldText
                ? tokens['ki-typography-weight-body-bold']
                : tokens[`${tag}-label-font-weight`],
              color: tokens[`${tag}-${state}-label-fg`],
              flexShrink: 1,
            }}
          >
            {options.label}
          </Text>
          {options.labelHint && (
            <Text
              style={{ ...theme.typography['caption-1'], color: tokens[`${tag}-label-hint-fg`] }}
            >
              {options.labelHint}
            </Text>
          )}
        </View>
      )}
      <View
        style={{
          direction,
          flexDirection: 'row',
          alignItems: 'center',
          gap: tag === 'ki-input' ? tokens['ki-input-gap'] : undefined,
          minHeight,
          borderRadius: radius,
          backgroundColor: fill,
          borderColor: border,
          borderStartWidth: inlineBorder,
          borderEndWidth: inlineBorder,
          borderTopWidth:
            filled && !error
              ? tokens['ki-layout-spacing-zero']
              : tokens[`${tag}-border-block-start-width`],
          borderBottomWidth:
            filled && !error
              ? tag === 'ki-input'
                ? tokens['ki-input-filled-border-block-end-width']
                : tokens['ki-control-border-width']
              : tokens[`${tag}-border-block-end-width`],
          outlineColor: focused && !disabled ? tokens[`${tag}-focus-ring-color`] : undefined,
          outlineWidth: focused && !disabled ? tokens[`${tag}-focus-ring-width`] : undefined,
          outlineOffset: focused && !disabled ? tokens[`${tag}-focus-ring-offset`] : undefined,
        }}
      >
        <FieldAffix>{options.start}</FieldAffix>
        <TextInput
          accessibilityLabel={fieldName(options.label, options.requiredInstruction)}
          accessibilityHint={fieldHint(
            options.requiredInstruction ? undefined : options.labelHint,
            error ?? options.helpText,
          )}
          accessibilityRole={options.search ? 'search' : undefined}
          accessibilityState={{ disabled }}
          autoComplete={autocomplete(options.autocomplete)}
          editable={editable}
          focusable={!disabled}
          keyboardType={options.keyboardType}
          secureTextEntry={options.secureTextEntry}
          placeholder={options.placeholder}
          placeholderTextColor={tokens[`${tag}-${state}-placeholder-fg`]}
          maxLength={max}
          multiline={multiline}
          submitBehavior={multiline ? 'newline' : 'blurAndSubmit'}
          onChangeText={edit}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={commit}
          value={draft}
          style={{
            ...theme.typography['body-1'],
            direction,
            writingDirection: direction,
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens[`${tag}-font-weight`],
            fontSize:
              theme.density === 'touch'
                ? Math.max(tokens[`${metric}-font-size`], tokens[`${tag}-font-size-touch`])
                : tokens[`${metric}-font-size`],
            lineHeight,
            color: tokens[`${tag}-${state}-fg`],
            minHeight:
              options.rows === undefined
                ? minHeight
                : Math.max(
                    minHeight,
                    options.rows * lineHeight * theme.fontScale + paddingBlock + paddingBlock,
                  ),
            textAlignVertical: multiline ? 'top' : 'center',
            paddingVertical: paddingBlock,
            paddingStart: tokens[`${metric}-padding-inline`],
            paddingEnd: tokens[`${metric}-padding-inline`],
            minWidth: tokens['ki-control-size-touch'],
            flex: 1,
          }}
        />
        <FieldAffix>{options.end}</FieldAffix>
        <FieldAffix>{options.action}</FieldAffix>
      </View>
      <FieldMessage help={options.helpText} error={error} />
      {count && (
        <Text
          style={{
            ...theme.typography['caption-1'],
            alignSelf: 'flex-end',
            color: tokens[over ? 'ki-text-danger-high-em' : 'ki-text-med-em'],
          }}
        >
          {count}
        </Text>
      )}
    </View>
  );
}
