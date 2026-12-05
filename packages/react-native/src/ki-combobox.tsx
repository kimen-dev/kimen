import { useAuthoredField, useFormDisabled } from './form-controller.js';
import { normalizedValues, sameSelection } from '#kimen-shared/ki-combobox-options';
import { chooseComboboxValue, comboboxChoices } from '#kimen-shared/ki-combobox-selection';
import { optionValue } from '#kimen-shared/ki-select-selection';
import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';

import { useAnnouncement } from './activity.js';
import { ChoiceRow } from './choice-row.js';
import { fieldHint, FieldMessage, useFieldError } from './field-ui.js';
import { resolveKiComboboxProps } from './generated/ki-combobox.js';
import type { KiComboboxProps } from './generated/ki-combobox.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { KiChip } from './ki-chip.js';
import { KiOption } from './ki-option.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { PickerModal } from './picker-modal.js';
import { usePickerPresentation } from './picker-presentation.js';
import { useComponentTheme } from './theme-context.js';
import { plainSlotText } from './overlay-text.js';

export type { KiComboboxProps } from './generated/ki-combobox.js';

type Selection = string | string[];
interface ComboChoice {
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  description?: string | undefined;
  leading?: ReactNode;
  match?: readonly [number, number];
}

export function KiCombobox(props: KiComboboxProps): ReactElement {
  const options = resolveKiComboboxProps(props);
  const { tokens, direction, typography } = useComponentTheme('ki-combobox');
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef<Selection>(options.defaultValue ?? '');
  const [picked, setPicked] = useState({ value: initial.current });
  const [query, setQuery] = useState<string>();
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const selected = normalizedValues(
    options.provided.value ? options.value : picked.value,
    options.multiple,
  );
  const opener = useRef<ComponentRef<typeof TextInput>>(null);
  const editor = useRef<ComponentRef<typeof TextInput>>(null);
  const pendingNotification = useRef<{ value: Selection }>(null);
  const labels = useRef(new Map<string, string>());
  const custom = useFieldError(options.customError);
  const unique = new Set<string>();
  const roster = Children.toArray(options.children).flatMap((child): ComboChoice[] => {
    if (!isValidElement<KiOptionProps>(child) || child.type !== KiOption) return [];
    const option = resolveKiOptionProps(child.props);
    const label = plainSlotText(option.children).trim();
    const value = optionValue(option.value, label);
    if (unique.has(value)) return [];
    unique.add(value);
    return [
      {
        id: value === 'custom' ? 'option:custom' : `option:${value}`,
        value,
        label: label || value,
        disabled: option.disabled,
        description: option.description,
        leading: option.start,
      },
    ];
  });
  const choices: ComboChoice[] = comboboxChoices(
    roster,
    query ?? '',
    options.filter,
    selected,
    options.allowCustom ? options.addLabel : undefined,
    options.loading,
  );
  const presented = open && !disabled;
  const presentation = usePickerPresentation(presented);
  const count =
    choices.length === 1
      ? options.resultOneLabel
      : options.resultCountLabel.replaceAll('{count}', String(choices.length));
  const status = options.loading ? options.loadingLabel : count;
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
      if (!options.provided.value) setPicked({ value: initial.current });
    },
  });
  const error = disabled ? undefined : (custom.error ?? field.error);
  const labelFor = (value: string) =>
    roster.find((item) => item.value === value)?.label ?? labels.current.get(value) ?? value;

  useLayoutEffect(() => {
    if (disabled && open) {
      setOpen(false);
      setQuery(undefined);
      setFocused(false);
    }
  }, [open, disabled]);

  useLayoutEffect(() => {
    labels.current = new Map(selected.map((value) => [value, labelFor(value)]));
    if (!pendingNotification.current) return;
    const detail = pendingNotification.current;
    pendingNotification.current = null;
    options.onChange?.(detail);
  });

  function dismiss() {
    if (!presentation.active()) return;
    presentation.retire();
    setOpen(false);
    setQuery(undefined);
  }

  function commit(values: string[]) {
    if (sameSelection(selected, values)) return;
    custom.withdraw();
    field.clearError();
    const value = options.multiple ? values : (values[0] ?? '');
    pendingNotification.current = { value };
    setPicked({ value });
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
          busy: options.loading,
        }}
        editable={!disabled}
        autoFocus={modal}
        value={modal ? (query ?? '') : options.multiple ? '' : labelFor(selected[0] ?? '')}
        placeholder={options.placeholder}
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
        style={{
          ...typography['body-1'],
          fontSize: Math.max(
            typography['body-1'].fontSize,
            tokens['ki-combobox-input-touch-font-size'],
          ),
          minHeight: Math.max(tokens['ki-control-size-touch'], tokens['ki-combobox-field-height']),
          borderColor: error
            ? tokens['ki-text-danger-high-em']
            : tokens['ki-combobox-field-border'],
          backgroundColor: tokens['ki-combobox-field-bg'],
          color: tokens['ki-combobox-field-fg'],
          borderWidth: tokens['ki-control-border-width'],
          borderRadius: tokens['ki-control-radius-item'],
          paddingStart: tokens['ki-layout-spacing-sm'],
          paddingEnd: tokens['ki-layout-spacing-sm'],
          outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
          outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
        }}
      />
    );
  }

  return (
    <View style={{ direction, gap: tokens['ki-layout-spacing-xs'] }}>
      <Text
        accessible={false}
        importantForAccessibility="no"
        style={{ ...typography['body-1'], color: tokens['ki-combobox-field-fg'] }}
      >
        {options.label}
      </Text>
      {options.multiple && selected.length > 0 && (
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-layout-spacing-xs'] }}
        >
          {selected.map((value) => (
            <KiChip
              key={value}
              value={value}
              type="input"
              removable
              disabled={disabled}
              removeAriaLabel={options.removeLabel.replaceAll('{label}', labelFor(value))}
              onKiRemove={() => {
                if (!disabled) {
                  commit(selected.filter((item) => item !== value));
                  focusOverlayTarget(opener.current);
                }
                return false;
              }}
            >
              {labelFor(value)}
            </KiChip>
          ))}
        </View>
      )}
      {input(false)}
      <FieldMessage error={error} help={options.helpText} />
      <PickerModal
        open={presented}
        label={options.label}
        closeLabel={options.closeLabel}
        opener={opener}
        initialFocus={editor}
        onClose={dismiss}
        header={input(true)}
        panelStyle={{
          backgroundColor: tokens['ki-combobox-listbox-bg'],
          borderColor: tokens['ki-combobox-listbox-border'],
          borderWidth: tokens['ki-control-border-width'],
          boxShadow:
            Platform.OS === 'android' && Platform.Version < 28
              ? undefined
              : [...tokens['ki-combobox-listbox-shadow']],
        }}
        listStyle={{ maxHeight: tokens['ki-combobox-listbox-max-block-size'] }}
      >
        {choices.length === 0 && (
          <Text style={{ ...typography['body-1'], color: tokens['ki-combobox-listbox-fg'] }}>
            {options.loading ? options.loadingLabel : options.emptyLabel}
          </Text>
        )}
        {choices.map((choice) => {
          const [start, end] = choice.match ?? [0, 0];
          return (
            <ChoiceRow
              key={choice.id}
              label={choice.label}
              description={choice.description}
              leading={choice.leading}
              selected={selected.includes(choice.value)}
              surface={tokens['ki-combobox-listbox-bg']}
              pressedFill={tokens['ki-combobox-option-active-bg']}
              disabled={choice.disabled ?? false}
              onActivate={() => {
                choose(choice);
              }}
            >
              {choice.label.slice(0, start)}
              <Text style={{ color: tokens['ki-combobox-match-fg'] }}>
                {choice.label.slice(start, end)}
              </Text>
              {choice.label.slice(end)}
            </ChoiceRow>
          );
        })}
      </PickerModal>
    </View>
  );
}
