import { labelMatcher, normalizedValues, sameSelection } from '#kimen-shared/ki-combobox-options';
import { useAuthoredField, useFormDisabled } from './form-controller.js';
import { chooseComboboxValue, comboboxChoices } from '#kimen-shared/ki-combobox-selection';
import { isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';

import { authoredChildren } from './authored-children.js';
import { resolveAuthoredValue } from './authored-value.js';
import { useAnnouncement } from './activity.js';
import { ChipControl } from './chip-control.js';
import { ChoiceRow } from './choice-row.js';
import { fieldHint, FieldMessage, useFieldError } from './field-ui.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import { resolveKiComboboxProps } from './generated/ki-combobox.js';
import type { KiComboboxProps } from './generated/ki-combobox.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { isPlainCaption } from './inline-label.js';
import { KiOption } from './ki-option.js';
import { optionContent } from './option-context.js';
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
  name?: string | undefined;
  caption?: string | undefined;
  content?: ReactNode;
  hideCaption?: boolean;
}

interface ChoiceLabel {
  display: string;
  name: string | undefined;
}

export function KiCombobox(props: KiComboboxProps): ReactElement {
  const options = resolveKiComboboxProps(props);
  const { tokens, direction, typography } = useComponentTheme('ki-combobox');
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef<Selection>(options.defaultValue ?? '');
  const [picked, setPicked] = useState<Selection | undefined>(
    options.provided.value ? options.value : initial.current,
  );
  const [emptyChoiceFrom, setEmptyChoiceFrom] = useState<string | null>();
  const [query, setQuery] = useState<string>();
  const [open, setOpen] = useState(false);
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
    options.allowCustom ? options.addLabel : undefined,
    options.loading,
  );
  const matchCaption = labelMatcher(query ?? '', options.filter);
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
      options.onChange?.(detail);
    }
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
        accessibilityValue={
          !modal && !options.multiple && currentLabel?.name
            ? { text: currentLabel.name }
            : undefined
        }
        value={modal ? (query ?? '') : options.multiple ? '' : (currentLabel?.display ?? '')}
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
          minWidth: tokens['ki-control-size-touch'],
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
                  removeAriaLabel: options.removeLabel.replaceAll('{label}', () =>
                    collision ? value : name,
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
        {choices.map((choice, index) => {
          const caption = choice.caption ?? choice.label;
          const [start, end] = (caption === choice.label
            ? choice.match
            : matchCaption(caption)) ?? [0, 0];
          return (
            <ChoiceRow
              key={choice.id}
              label={
                choice.hideCaption
                  ? `${options.label} ${String(index + 1)}`
                  : choice.id === 'custom'
                    ? choice.label
                    : choice.name
              }
              hideCaption={choice.hideCaption}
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
              {choice.content ?? (
                <>
                  {caption.slice(0, start)}
                  <Text style={{ color: tokens['ki-combobox-match-fg'] }}>
                    {caption.slice(start, end)}
                  </Text>
                  {caption.slice(end)}
                </>
              )}
            </ChoiceRow>
          );
        })}
      </PickerModal>
    </View>
  );
}
