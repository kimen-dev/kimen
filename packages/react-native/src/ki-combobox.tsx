import { normalizedValues, sameSelection } from '#kimen-shared/ki-combobox-options';
import { useAuthoredField, useFormDisabled } from './form-controller.js';
import { chooseComboboxValue, comboboxChoices } from '#kimen-shared/ki-combobox-selection';
import { isValidElement, lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { Text, TextInput, View } from 'react-native';

import { authoredChildren } from './authored-children.js';
import { resolveAuthoredValue } from './authored-value.js';
import { useAnnouncement } from './activity.js';
import { ChipControl } from './chip-control.js';
import type { ComboChoice } from './combobox-picker.js';
import { fieldHint, FieldMessage, useFieldError } from './field-ui.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import { resolveKiComboboxProps } from './generated/ki-combobox.js';
import type { KiComboboxProps } from './generated/ki-combobox.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { isPlainCaption } from './inline-label.js';
import { KiOption } from './ki-option.js';
import { useLocalizer } from './locale-text.js';
import { optionContent } from './option-context.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { useOverlayEscape } from './overlay-escape.js';
import { usePickerPresentation } from './picker-presentation.js';
import { useComponentTheme } from './theme-context.js';
import { plainSlotText } from './overlay-text.js';
import { singleLineInput } from './single-line-input.js';

export type { KiComboboxProps } from './generated/ki-combobox.js';

type Selection = string | string[];
const ComboboxPicker = lazy(async () => ({
  default: (await import('./combobox-picker.js')).ComboboxPicker,
}));

interface ChoiceLabel {
  display: string;
  name: string | undefined;
}

export function KiCombobox(props: KiComboboxProps): ReactElement {
  const options = resolveKiComboboxProps(props);
  const localized = useLocalizer('ki-combobox');
  const { tokens, direction, typography, fontScale } = useComponentTheme('ki-combobox');
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef<Selection>(options.defaultValue ?? '');
  const [picked, setPicked] = useState<Selection | undefined>(
    options.provided.value ? options.value : initial.current,
  );
  const [emptyChoiceFrom, setEmptyChoiceFrom] = useState<string | null>();
  const [query, setQuery] = useState<string>();
  const [open, setOpen] = useState(false);
  const [pickerReady, setPickerReady] = useState(false);
  const [focused, setFocused] = useState(false);
  const opener = useRef<ComponentRef<typeof TextInput>>(null);
  const editor = useRef<ComponentRef<typeof TextInput>>(null);
  const pendingNotification = useRef<{ value: Selection }>(null);
  const labels = useRef(new Map<string, ChoiceLabel>());
  const custom = useFieldError(options.customError);
  const unique = new Set<string>();
  const roster = authoredChildren(options.children).flatMap((child): ComboChoice[] => {
    if (!isValidElement<KiOptionProps>(child) || child.type !== KiOption) return [];
    const option = resolveKiOptionProps(child.props);
    const value = resolveAuthoredValue(option.value, plainSlotText(option.children), option.label);
    if (unique.has(value)) return [];
    unique.add(value);
    const text = optionContent(option);
    const fallback =
      text.display || text.hideCaption || option.accessibilityLabel ? undefined : value;
    const caption =
      fallback ?? (isPlainCaption(text.children) ? plainSlotText(text.children) : undefined);
    return [
      {
        id: `option:${value}`,
        value,
        label: text.display || value,
        name: text.label ?? fallback,
        hideCaption: text.hideCaption,
        caption,
        content: caption === undefined ? text.children : undefined,
        disabled: option.disabled,
        description: option.description,
        leading: option.start,
      },
    ];
  });
  const controlled = options.provided.value;
  const value = controlled ? options.value : picked;
  const pickedEmpty = Array.isArray(picked) && picked[0] === '';
  const arrayValue = Array.isArray(value);
  const firstValue = arrayValue ? value[0] : value;
  const selected =
    firstValue === '' &&
    !options.multiple &&
    unique.has('') &&
    (arrayValue || (controlled && (pickedEmpty || emptyChoiceFrom !== undefined)))
      ? ['']
      : normalizedValues(value, options.multiple);
  const choices: ComboChoice[] = comboboxChoices(
    roster,
    query ?? '',
    options.filter,
    selected,
    options.allowCustom ? localized('addLabel', options.addLabel) : undefined,
    options.loading,
  );
  const presented = open && !disabled;
  const presentation = usePickerPresentation(presented);
  useOverlayEscape(presented && !pickerReady, leave);
  const count =
    choices.length === 1
      ? localized('resultOneLabel', options.resultOneLabel)
      : localized('resultCountLabel', options.resultCountLabel).replaceAll(
          '{count}',
          String(choices.length),
        );
  const status = options.loading ? localized('loadingLabel', options.loadingLabel) : count;
  useAnnouncement(presented ? status : undefined);
  const field = useAuthoredField({
    name: options.name,
    label: options.label,
    disabled,
    target: opener,
    value: options.multiple ? selected : selected[0],
    invalid:
      custom.error ??
      (options.required && selected.length === 0 ? (options.errorText ?? true) : false),
    reset: () => {
      dismiss();
      setQuery(undefined);
      pendingNotification.current = null;
      custom.withdraw();
      setEmptyChoiceFrom(undefined);
      setPicked(options.provided.value ? undefined : initial.current);
    },
  });
  const error = disabled ? undefined : (custom.error ?? field.error);
  function labelFor(value: string): ChoiceLabel {
    const choice = roster.find((item) => item.value === value);
    if (choice) return { display: choice.label, name: choice.name };
    return labels.current.get(value) ?? { display: value, name: value };
  }
  const currentLabel = selected[0] === undefined ? undefined : labelFor(selected[0]);
  const chips = options.multiple
    ? selected.map((value) => {
        const { display, name } = labelFor(value);
        return { display, value, name: name ?? (display || value) };
      })
    : [];

  useLayoutEffect(() => {
    if (disabled && open) {
      setOpen(false);
      setQuery(undefined);
      setFocused(false);
    }
  }, [open, disabled]);

  useLayoutEffect(() => {
    labels.current = new Map(selected.map((value) => [value, labelFor(value)]));
    if (
      emptyChoiceFrom !== undefined &&
      (!controlled || options.multiple || value === '' || emptyChoiceFrom !== (firstValue ?? null))
    ) {
      setEmptyChoiceFrom(undefined);
      // A refresh can temporarily leave the acknowledged value out of the roster.
      if (controlled && !options.multiple && value === '') setPicked(['']);
    } else if (controlled && pickedEmpty && (value !== '' || options.multiple)) {
      setPicked(undefined);
    }
    const detail = pendingNotification.current;
    if (detail) {
      pendingNotification.current = null;
      options.onInput?.(detail);
      options.onChange?.(detail);
    }
  });

  function dismiss() {
    if (!presentation.active()) return;
    presentation.retire();
    setOpen(false);
    setQuery(undefined);
  }

  /** Closing on deleted text empties a single choice instead of restoring it. */
  function leave() {
    if (presentation.active() && !options.multiple && query?.trim() === '') commit([]);
    dismiss();
  }

  function commit(values: string[]) {
    if (sameSelection(selected, values)) return;
    custom.withdraw();
    field.clearError();
    const value = options.multiple ? values : (values[0] ?? '');
    const emptyChoice = !options.multiple && values[0] === '';
    pendingNotification.current = { value };
    // Keep an empty choice pending while the host still supplies the previous value.
    setEmptyChoiceFrom(controlled && emptyChoice ? (firstValue ?? null) : undefined);
    setPicked(!controlled && emptyChoice ? [''] : value);
  }

  function choose(choice: ComboChoice) {
    if (!presentation.active() || disabled || options.loading || choice.disabled) return;
    commit(chooseComboboxValue(selected, choice.value, options.multiple));
    if (options.multiple) setQuery(undefined);
    else dismiss();
  }

  function edit(value: string) {
    if (disabled) return;
    setOpen(true);
    setQuery(value);
    options.onKiInput?.({ value });
  }

  const fontSize = Math.max(
    typography['body-1'].fontSize,
    tokens['ki-combobox-input-touch-font-size'],
  );
  const vertical = tokens['ki-layout-spacing-xxs'];
  const height = Math.max(
    tokens['ki-control-size-touch'],
    tokens['ki-combobox-field-height'],
    Math.max(typography['body-1'].lineHeight, fontSize) * fontScale + 2 * vertical,
  );
  const fullEditorRow =
    Math.max(typography['body-1'].lineHeight, fontSize) * fontScale + 2 * vertical >
    tokens['ki-control-size-touch'];
  const fieldPaint = {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    alignItems: 'center' as const,
    gap: tokens['ki-layout-spacing-xs'],
    borderColor: disabled
      ? tokens['ki-outline-low-em']
      : error
        ? tokens['ki-outline-danger-high-em']
        : tokens['ki-combobox-field-border'],
    backgroundColor: tokens[disabled ? 'ki-surface-disabled-base-em' : 'ki-combobox-field-bg'],
    borderWidth: tokens['ki-outline-hairline-width'],
    borderRadius: tokens['ki-corner-field-surface'],
    paddingStart: tokens['ki-layout-spacing-md'] * tokens['ki-density-space-scale'],
    paddingEnd: tokens['ki-layout-spacing-md'] * tokens['ki-density-space-scale'],
    outlineColor: focused && !disabled ? tokens['ki-focus-ring-color'] : undefined,
    outlineWidth: focused && !disabled ? tokens['ki-focus-ring-width'] : undefined,
    outlineOffset: focused && !disabled ? tokens['ki-focus-ring-offset'] : undefined,
  };

  function input(modal: boolean) {
    return (
      <TextInput
        ref={modal ? editor : opener}
        onLayout={modal ? undefined : field.onLayout}
        accessibilityRole="combobox"
        accessibilityLabel={options.label}
        accessibilityHint={fieldHint(error ?? options.helpText, modal ? status : undefined)}
        accessibilityState={{
          disabled: disabled,
          expanded: presented,
          busy: options.loading || (presented && !pickerReady),
        }}
        editable={!disabled}
        autoFocus={modal}
        accessibilityValue={
          !modal && !options.multiple && currentLabel?.name
            ? { text: currentLabel.name }
            : undefined
        }
        value={
          modal || (presented && !pickerReady && query !== undefined)
            ? (query ?? '')
            : options.multiple
              ? ''
              : (currentLabel?.display ?? '')
        }
        onAccessibilityEscape={!modal && presented && !pickerReady ? leave : undefined}
        placeholder={options.placeholder}
        placeholderTextColor={tokens[disabled ? 'ki-text-base-em' : 'ki-text-supporting']}
        onFocus={() => {
          if (modal && !presentation.active()) return;
          setFocused(true);
          if (!disabled && !modal) setOpen(true);
        }}
        onBlur={() => {
          if (modal && !presentation.active()) return;
          setFocused(false);
        }}
        onChangeText={(text) => {
          if (!modal || presentation.active()) edit(text);
        }}
        onKeyPress={({ nativeEvent: { key } }) => {
          if (
            key === 'Backspace' &&
            options.multiple &&
            !disabled &&
            !query &&
            selected.length > 0 &&
            (modal ? presentation.active() : !presented)
          ) {
            commit(selected.slice(0, -1));
          }
        }}
        submitBehavior={modal ? 'submit' : undefined}
        onSubmitEditing={() => {
          if (query?.trim() === '') leave();
        }}
        style={{
          ...typography['body-1'],
          fontSize,
          minWidth: tokens['ki-control-size-touch'],
          flexBasis: fullEditorRow ? `${String(100)}%` : tokens['ki-combobox-input-basis'],
          flexGrow: 1,
          flexShrink: 1,
          minHeight: height,
          color: tokens[disabled ? 'ki-text-base-em' : 'ki-combobox-field-fg'],
          paddingVertical: vertical,
          ...singleLineInput(),
        }}
      />
    );
  }

  return (
    <View testID={options.testID} style={{ direction, gap: tokens['ki-layout-spacing-xs'] }}>
      {!options.labelHidden && (
        <Text
          accessible={false}
          importantForAccessibility="no"
          style={{
            ...typography['body-1'],
            color: tokens[disabled ? 'ki-text-base-em' : 'ki-text-supporting'],
          }}
        >
          {options.label}
        </Text>
      )}
      <View style={fieldPaint}>
        {chips.map(({ display, value, name }) => {
          const collision = chips.some(
            (peer) => peer.value !== value && (peer.value === name || peer.name === name),
          );
          return (
            <ChipControl
              key={value}
              label={display.trim()}
              options={resolveKiChipProps({
                value,
                type: 'input',
                removable: true,
                disabled: disabled,
                children: display,
                removeAriaLabel: localized('removeLabel', options.removeLabel).replaceAll(
                  '{label}',
                  () => (collision ? value : name),
                ),
                onKiRemove: () => {
                  if (!disabled) {
                    commit(selected.filter((item) => item !== value));
                    focusOverlayTarget(opener.current);
                  }
                  return false;
                },
              })}
            />
          );
        })}
        {input(false)}
      </View>
      <FieldMessage error={error} help={options.helpText} />
      {(presented || pickerReady) && (
        <Suspense fallback={null}>
          <ComboboxPicker
            open={presented}
            options={options}
            choices={choices}
            selected={selected}
            query={query ?? ''}
            opener={opener}
            editor={editor}
            dismiss={leave}
            choose={choose}
            header={<View style={fieldPaint}>{input(true)}</View>}
            onMount={setPickerReady}
          />
        </Suspense>
      )}
    </View>
  );
}
