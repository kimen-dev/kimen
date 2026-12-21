import {
  countText,
  fieldCountAnnouncement,
  fieldTextLength,
  normalizeLengthLimit,
} from '#kimen-shared/field-count';
import { useInsertionEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Platform, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useNativeFocus } from './native-focus.js';
import type { AccessibilityProps, TextInputProps, TextStyle } from 'react-native';

import { useAnnouncement } from './activity.js';
import { FieldAffix, fieldHint, FieldMessage, fieldName, useFieldError } from './field-ui.js';
import { useAuthoredField, useFormDisabled } from './form-controller.js';
import { usePointerHover } from './pointer-hover.js';
import { textFieldAppearance } from './text-field-appearance.js';
import type { FieldSize, FieldTag } from './text-field-appearance.js';
import { useComponentTheme } from './theme-context.js';
import { singleLineInput } from './single-line-input.js';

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
  readonly testID?: string | undefined;
  readonly tag: FieldTag;
  readonly acceptsKind?: ((value: string) => boolean) | undefined;
  readonly name?: string | undefined;
  readonly defaultValue?: string;

  readonly label: string;
  readonly labelHidden?: boolean | undefined;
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
  readonly softMaxlength?: boolean;
  readonly normalizeEdit?: (input: string) => string;
  readonly minlength?: number | undefined;
  readonly maxlengthErrorText?: string | undefined;
  readonly validationMessages?: {
    readonly required: string;
    readonly tooShort: (minimum: number) => string;
  };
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

interface ReadOnlyAndroidTextProps {
  accessibility: Pick<
    AccessibilityProps,
    'accessibilityHint' | 'accessibilityLabel' | 'accessibilityState'
  >;
  value: string;
  selectable: boolean;
  multiline: boolean;
  style: TextStyle;
  placeholder?: string | undefined;
  placeholderColor: string;
  focusEvents: { onFocus: () => void; onBlur: () => void };
}

function ReadOnlyAndroidText({
  accessibility,
  value,
  selectable,
  multiline,
  style,
  placeholder,
  placeholderColor,
  focusEvents,
}: ReadOnlyAndroidTextProps): ReactElement {
  const accessibilityValue = value ? { text: value } : undefined;
  const text = (
    <Text
      {...(selectable && {
        ...accessibility,
        accessible: true,
        accessibilityRole: 'text' as const,
        accessibilityValue,
      })}
      selectable={selectable}
      numberOfLines={multiline ? undefined : 1}
      style={value ? style : [style, { color: placeholderColor }]}
    >
      {value || placeholder}
    </Text>
  );
  // Android Text emits native focus through its View manager. Listen at the
  // wrapper so the selectable text stays the only hardware focus target.
  if (selectable) {
    return (
      <View {...focusEvents} accessible={false} focusable={false} style={{ flex: 1 }}>
        {text}
      </View>
    );
  }
  const enabled = !accessibility.accessibilityState?.disabled;
  return (
    <View
      {...accessibility}
      {...focusEvents}
      accessible={enabled}
      focusable={enabled}
      screenReaderFocusable={!enabled}
      importantForAccessibility="yes"
      accessibilityRole="text"
      accessibilityValue={accessibilityValue}
      style={{ flex: 1 }}
    >
      {text}
    </View>
  );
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
  const { focused, focusEvents } = useNativeFocus(!disabled);
  const androidReadonly = Platform.OS === 'android' && options.readonly;
  const iosReadonly = Platform.OS === 'ios' && options.readonly && tag === 'ki-input';
  const [touched, setTouched] = useState(false);
  const { hovered, pointer } = usePointerHover();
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
  // An over-limit textarea stays intact while the platform permits corrections.
  const nativeMax = tag === 'ki-textarea' && max !== undefined ? Math.max(max, length) : max;
  const min = normalizeLengthLimit(options.minlength);
  const tooLong = (text: string) => max !== undefined && fieldTextLength(text) > max;
  function constraint(text: string): string | boolean {
    if (tooLong(text))
      return fieldHint(options.errorText) ?? fieldHint(options.maxlengthErrorText) ?? true;
    const textLength = fieldTextLength(text);
    if (textLength === 0)
      return (
        options.required && (options.errorText ?? options.validationMessages?.required ?? true)
      );
    if (min !== undefined && textLength < min)
      return options.errorText ?? options.validationMessages?.tooShort(min) ?? true;
    return options.acceptsKind?.(text) === false && (options.errorText ?? true);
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
  const showHover = tag === 'ki-input' && state === 'rest' && hovered;
  const { width } = useWindowDimensions();
  const [fieldWidth, setFieldWidth] = useState<number>();
  const fontSize =
    theme.density === 'touch'
      ? Math.max(tokens[`${metric}-font-size`], tokens[`${tag}-font-size-touch`])
      : tokens[`${metric}-font-size`];
  const editorHeight = Math.max(
    minHeight,
    Math.max(fontSize, lineHeight) * theme.fontScale + 2 * paddingBlock,
  );
  const inputInset = tokens[`${metric}-padding-inline`];
  const stackedAction =
    tag === 'ki-input' &&
    options.action != null &&
    (lineHeight * theme.fontScale > minControl || (fieldWidth ?? width) < 6 * minControl);
  const count = options.showCount && max !== undefined ? countText(length, max) : undefined;

  const accessibility = {
    accessibilityLabel: fieldName(
      options.label,
      options.requiredInstruction ?? fieldHint(options.labelHint),
    ),
    accessibilityHint: fieldHint(error ?? options.helpText, count),
    accessibilityState: { disabled },
  };
  const editorStyle: TextStyle = {
    ...theme.typography['body-1'],
    direction,
    writingDirection: direction,
    fontWeight: boldText ? tokens['ki-typography-weight-body-bold'] : tokens[`${tag}-font-weight`],
    fontSize,
    lineHeight,
    ...(multiline ? undefined : singleLineInput()),
    color: showHover ? tokens['ki-input-hover-fg'] : paint.ink,
    minHeight:
      options.rows === undefined
        ? editorHeight
        : Math.max(
            editorHeight,
            options.rows * lineHeight * theme.fontScale + paddingBlock + paddingBlock,
          ),
    textAlignVertical: multiline ? 'top' : 'center',
    paddingVertical: paddingBlock,
    paddingStart: tag === 'ki-input' ? tokens['ki-layout-spacing-zero'] : inputInset,
    paddingEnd: tag === 'ki-input' ? tokens['ki-layout-spacing-zero'] : inputInset,
    minWidth: tokens['ki-control-size-touch'],
    flex: 1,
  };
  const readOnlyValue =
    androidReadonly && options.secureTextEntry ? '•'.repeat(draft.length) : draft;

  function edit(input: string): void {
    if (!editable) return;
    const next = options.normalizeEdit?.(input) ?? input;
    if (next === draft) return;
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
    if (blur) focusEvents.onBlur();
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

  const editor = !androidReadonly && (
    <TextInput
      ref={target}
      {...(iosReadonly ? { accessible: false } : accessibility)}
      accessibilityRole={options.search ? 'search' : undefined}
      autoComplete={autocomplete(options.autocomplete)}
      editable={editable}
      focusable={!disabled && !iosReadonly}
      keyboardType={options.keyboardType}
      secureTextEntry={options.secureTextEntry}
      placeholder={options.placeholder}
      placeholderTextColor={showHover ? tokens['ki-input-hover-placeholder-fg'] : paint.placeholder}
      maxLength={options.softMaxlength ? undefined : nativeMax}
      multiline={multiline}
      submitBehavior={multiline ? 'newline' : field.submitOnEditing ? 'submit' : 'blurAndSubmit'}
      onChangeText={edit}
      onFocus={focusEvents.onFocus}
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
  );

  const entry = (
    <>
      <FieldAffix>{options.start}</FieldAffix>
      {androidReadonly ? (
        <ReadOnlyAndroidText
          accessibility={accessibility}
          value={readOnlyValue}
          selectable={!disabled && !options.secureTextEntry && draft.length > 0}
          multiline={multiline}
          style={editorStyle}
          placeholder={options.placeholder}
          placeholderColor={paint.placeholder}
          focusEvents={focusEvents}
        />
      ) : iosReadonly ? (
        // A noneditable UITextField is disabled by React Native. A native
        // View offers a reading and system-focus target for its value.
        <View
          {...accessibility}
          {...focusEvents}
          accessible
          accessibilityRole="text"
          accessibilityValue={
            draft ? { text: options.secureTextEntry ? '•'.repeat(draft.length) : draft } : undefined
          }
          focusable={!disabled}
          style={{ flex: 1 }}
        >
          {editor}
        </View>
      ) : (
        editor
      )}
      <FieldAffix>{options.end}</FieldAffix>
    </>
  );

  return (
    <View
      ref={layoutTarget}
      testID={options.testID}
      onLayout={field.onLayout}
      style={{ direction, gap: tokens[`${tag}-label-gap`] }}
    >
      {!options.labelHidden && (
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens[`${tag}-label-hint-gap`] }}
        >
          <Text
            accessibilityState={disabled ? { disabled } : undefined}
            style={{
              ...theme.typography['body-1'],
              fontSize: tokens[`${metric}-label-font-size`],
              lineHeight: tokens[`${metric}-label-line-height`],
              fontWeight: boldText
                ? tokens['ki-typography-weight-body-bold']
                : tokens[`${tag}-label-font-weight`],
              color: showHover
                ? tokens['ki-input-hover-label-fg']
                : tokens[`${tag}-${state}-label-fg`],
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
        {...(tag === 'ki-input' ? pointer : undefined)}
        onLayout={
          tag === 'ki-input' && options.action != null
            ? ({ nativeEvent }) => {
                setFieldWidth(nativeEvent.layout.width);
              }
            : undefined
        }
        style={{
          direction,
          flexDirection: stackedAction ? 'column' : 'row',
          alignItems: stackedAction ? 'stretch' : 'center',
          paddingStart: tag === 'ki-input' ? inputInset : undefined,
          paddingEnd:
            tag === 'ki-input'
              ? options.action != null
                ? tokens['ki-input-action-padding-end']
                : inputInset
              : undefined,
          paddingVertical: stackedAction ? paddingBlock : undefined,
          gap: tag === 'ki-input' ? tokens['ki-input-gap'] : undefined,
          minHeight,
          ...paint.shell,
          ...(showHover && {
            backgroundColor: tokens['ki-input-hover-bg'],
            borderColor: tokens['ki-input-hover-border'],
          }),
        }}
      >
        {tag === 'ki-input' && options.action != null ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: tokens['ki-input-gap'],
              flex: stackedAction ? undefined : 1,
              minWidth: minControl,
            }}
          >
            {entry}
          </View>
        ) : (
          entry
        )}
        <FieldAffix style={stackedAction ? { alignSelf: 'flex-end' } : undefined}>
          {options.action}
        </FieldAffix>
      </View>
      <FieldMessage help={options.helpText} error={error} count={count} over={over} />
    </View>
  );
}
