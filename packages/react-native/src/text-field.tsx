import {
  countText,
  fieldCountAnnouncement,
  fieldTextLength,
  normalizeLengthLimit,
} from '#kimen-shared/field-count';
import { useInsertionEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import type { TextInputProps, TextStyle } from 'react-native';

import { useAnnouncement } from './activity.js';
import { FieldAffix, fieldHint, FieldMessage, fieldName, useFieldError } from './field-ui.js';
import { useAuthoredField, useFormDisabled } from './form-controller.js';
import { textFieldAppearance } from './text-field-appearance.js';
import type { FieldSize, FieldTag } from './text-field-appearance.js';
import { useComponentTheme } from './theme-context.js';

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
  readonly acceptsKind?: ((value: string) => boolean) | undefined;
  readonly name?: string | undefined;
  readonly defaultValue?: string;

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
  readonly limitEdit?: ((draft: string, input: string) => string) | undefined;
  readonly rememberSelection?:
    | ((text: string, range: { start: number; end: number }) => void)
    | undefined;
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
  const { tag, value } = options;
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef(options.defaultValue ?? value);
  const target = useRef<ComponentRef<typeof TextInput>>(null);
  const layoutTarget = useRef<ComponentRef<typeof View>>(null);
  const theme = useComponentTheme(tag);
  const { tokens, direction, boldText } = theme;
  const controlled = options.valueProvided ? value : undefined;
  const [previous, setPrevious] = useState(controlled);
  const [local, setLocal] = useState(initial.current);
  const [editSession, setEditSession] = useState<{ start: string; text: string }>();
  const committedEdit = useRef<{
    session: NonNullable<typeof editSession>;
    submitting: boolean;
  }>(undefined);
  const [focused, setFocused] = useState(false);
  const androidReadonly = Platform.OS === 'android' && options.readonly;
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
  if (androidReadonly && focused) setFocused(false);
  const settled = controlled ?? local;
  const draft = editSession?.text ?? settled;
  useAnnouncement(announcement);
  const editable = !disabled && !options.readonly;
  useInsertionEffect(() => {
    committedEdit.current =
      editable && editSession ? { session: editSession, submitting: false } : undefined;
    return () => {
      committedEdit.current = undefined;
    };
  }, [editable, editSession]);
  const multiline = options.rows !== undefined;
  const max = normalizeLengthLimit(options.maxlength);
  const length = fieldTextLength(draft);
  const min = normalizeLengthLimit(options.minlength);
  const tooLong = (text: string) => max !== undefined && fieldTextLength(text) > max;
  function constraint(text: string): string | boolean {
    if (tooLong(text))
      return fieldHint(options.errorText) ?? fieldHint(options.maxlengthErrorText) ?? true;
    if (fieldTextLength(text) === 0) return options.required && (options.errorText ?? true);
    const invalid =
      (min !== undefined && fieldTextLength(text) < min) || options.acceptsKind?.(text) === false;
    return invalid && (options.errorText ?? true);
  }
  const over = tooLong(draft);
  const draftConstraint = (over || touched) && constraint(draft);
  const field = useAuthoredField({
    name: options.name,
    label: options.label,
    disabled,
    target,
    layoutTarget,
    value: draft,
    invalid: editable ? (custom.error ?? constraint(draft)) : false,
    reset: () => {
      committedEdit.current = undefined;
      if (controlled === undefined) setLocal(initial.current);
      setEditSession(undefined);
      setTouched(false);
      setAnnouncement(undefined);
      custom.withdraw();
    },
  });
  const validation =
    editable && typeof draftConstraint === 'string' ? draftConstraint.trim() : undefined;
  const error = disabled ? undefined : (custom.error ?? field.error ?? validation);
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
  const paint = textFieldAppearance(tokens, tag, metric, options.appearance, state, focused);
  const count = options.showCount && max !== undefined ? countText(length, max) : undefined;

  const accessibility = {
    accessibilityLabel: fieldName(options.label, options.requiredInstruction),
    accessibilityHint: fieldHint(
      options.requiredInstruction ? undefined : options.labelHint,
      error ?? options.helpText,
    ),
    accessibilityState: { disabled },
  };
  const editorStyle: TextStyle = {
    ...theme.typography['body-1'],
    direction,
    writingDirection: direction,
    fontWeight: boldText ? tokens['ki-typography-weight-body-bold'] : tokens[`${tag}-font-weight`],
    fontSize:
      theme.density === 'touch'
        ? Math.max(tokens[`${metric}-font-size`], tokens[`${tag}-font-size-touch`])
        : tokens[`${metric}-font-size`],
    lineHeight,
    color: paint.ink,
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
  };
  const readOnlyValue =
    androidReadonly && options.secureTextEntry ? '•'.repeat(draft.length) : draft;

  function edit(input: string): void {
    const next = options.limitEdit?.(draft, input) ?? input;
    if (!editable || next === draft) return;
    custom.withdraw();
    field.clearError();
    setEditSession({ start: editSession?.start ?? settled, text: next });
    if (options.showCount) {
      const update = fieldCountAnnouncement(length, fieldTextLength(next), max);
      if (update !== undefined) setAnnouncement(update);
    }
    options.onInput?.({ value: next });
  }

  function commit(blur = true): void {
    if (blur) setFocused(false);
    if (!editable) return;
    setTouched(true);
    const edit = committedEdit.current;
    if (!edit || edit.submitting) return;
    const { start, text } = edit.session;
    committedEdit.current = undefined;
    setEditSession(undefined);
    if (controlled === undefined) setLocal(text);
    if (text !== start) options.onChange?.({ value: text });
  }

  async function submitEditing(): Promise<void> {
    const edit = committedEdit.current;
    if (edit?.submitting) return;
    if (edit) edit.submitting = true;
    try {
      await field.submitOnEditing?.();
    } finally {
      if (edit === committedEdit.current) {
        if (edit) edit.submitting = false;
        commit(false);
      }
    }
  }

  return (
    <View
      ref={layoutTarget}
      onLayout={field.onLayout}
      style={{ direction, gap: tokens[`${tag}-label-gap`] }}
    >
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
          ...paint.shell,
        }}
      >
        <FieldAffix>{options.start}</FieldAffix>
        {androidReadonly ? (
          // A changed accessibility disabled state can enable Android's editor
          // when Fabric has no changed editable prop to send.
          <Text
            {...accessibility}
            accessible
            accessibilityRole="text"
            accessibilityValue={readOnlyValue ? { text: readOnlyValue } : undefined}
            selectable={!disabled && !options.secureTextEntry && draft.length > 0}
            numberOfLines={multiline ? undefined : 1}
            style={readOnlyValue ? editorStyle : [editorStyle, { color: paint.placeholder }]}
          >
            {readOnlyValue || options.placeholder}
          </Text>
        ) : (
          <TextInput
            ref={target}
            {...accessibility}
            accessibilityRole={options.search ? 'search' : undefined}
            autoComplete={autocomplete(options.autocomplete)}
            editable={editable}
            focusable={!disabled}
            keyboardType={options.keyboardType}
            secureTextEntry={options.secureTextEntry}
            placeholder={options.placeholder}
            placeholderTextColor={paint.placeholder}
            // The textarea fits edits after newline normalization in onChangeText.
            maxLength={tag === 'ki-textarea' ? undefined : max}
            multiline={multiline}
            submitBehavior={
              multiline ? 'newline' : field.submitOnEditing ? 'submit' : 'blurAndSubmit'
            }
            onChangeText={edit}
            onSelectionChange={
              options.rememberSelection &&
              (({ nativeEvent }) => {
                options.rememberSelection?.(draft, nativeEvent.selection);
              })
            }
            onFocus={() => {
              setFocused(true);
            }}
            onBlur={() => {
              commit();
            }}
            onSubmitEditing={
              !multiline && editable && field.submitOnEditing
                ? () => {
                    void submitEditing();
                  }
                : undefined
            }
            value={draft}
            style={editorStyle}
          />
        )}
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
