import '#kimen-glyph/chevron-down';
import { openHighlight } from '#kimen-shared/ki-select-keyboard';
import {
  committableOption,
  optionValue,
  resolveSelection,
} from '#kimen-shared/ki-select-selection';
import { typeaheadIndex } from '#kimen-shared/typeahead';
import { Children, isValidElement, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import { useFocusOutline } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { formPressed } from './form-contrast.js';
import { fieldHint, FieldMessage, fieldName, useFieldError } from './field-ui.js';
import { resolveKiOptionProps } from './generated/ki-option.js';
import type { KiOptionProps } from './generated/ki-option.js';
import { resolveKiSelectProps } from './generated/ki-select.js';
import type { KiSelectProps } from './generated/ki-select.js';
import { KiOption } from './ki-option.js';
import { NativeOption } from './option-context.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { PickerModal } from './picker-modal.js';
import { usePickerPresentation } from './picker-presentation.js';
import { useComponentTheme } from './theme-context.js';
import { plainSlotText } from './overlay-text.js';

export type { KiSelectProps } from './generated/ki-select.js';

interface OptionRow {
  child: ReactElement<KiOptionProps>;
  identity: string;
  label: string;
  value: string;
  disabled: boolean;
}

export function KiSelect(props: KiSelectProps): ReactElement {
  const options = resolveKiSelectProps(props);
  const { tokens, typography, direction, boldText } = useComponentTheme('ki-select');
  const opener = useRef<ComponentRef<typeof View>>(null);
  const externalOpener = options.openerRef;
  const bindOpener = useCallback(
    (node: ComponentRef<typeof View> | null) => {
      opener.current = node;
      if (externalOpener) externalOpener.current = node;
    },
    [externalOpener],
  );
  const initialRow = useRef<ComponentRef<typeof View>>(null);
  const targets = useRef(new Map<number, ComponentRef<typeof View>>());
  const [picked, setPicked] = useState<string>();
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const typeaheadFocus = useFocusOutline();
  const [typed, setTyped] = useState('');
  const [activeRow, setActiveRow] = useState<OptionRow['identity']>();
  const pending = useRef<{ value: string }>(null);
  const custom = useFieldError(options.customError);
  // Carry React's reconciliation keys from the roster to the rendered providers.
  const roster: OptionRow[] = [];
  for (const child of Children.toArray(options.children)) {
    if (!isValidElement<KiOptionProps>(child) || child.type !== KiOption || child.key === null)
      continue;
    const option = resolveKiOptionProps(child.props);
    const label = plainSlotText(option.children).trim();
    roster.push({
      child,
      identity: child.key,
      label,
      value: optionValue(option.value, label),
      disabled: option.disabled,
    });
  }
  const retained = roster.find(({ identity }) => identity === picked);
  const selected =
    options.provided.value && retained?.value !== options.value
      ? resolveSelection(roster, options.value)
      : retained;
  const selectedIndex = selected ? roster.indexOf(selected) : -1;
  const first = openHighlight(roster, selectedIndex);
  const match = roster.findIndex(({ identity, disabled }) => identity === activeRow && !disabled);
  const highlight = match < 0 ? first : match;
  const presented = open && !options.disabled;
  const presentation = usePickerPresentation(presented);
  const text = selected?.label ?? options.placeholder;
  const error = options.disabled ? undefined : custom.error;
  const name = fieldName(
    options.label,
    options.requiredInstruction ?? fieldHint(options.labelHint),
  );
  const size = options.size === 'md' ? 'ki-select' : (`ki-select-${options.size}` as const);
  const target = Math.max(
    tokens['ki-control-size-touch'],
    tokens['ki-select-min-target'],
    tokens[`${size}-height`],
  );

  useLayoutEffect(() => {
    if (options.disabled && open) {
      setOpen(false);
      setTyped('');
      setActiveRow(undefined);
    }
  }, [open, options.disabled]);

  useLayoutEffect(() => {
    if (picked !== undefined && (!retained || selected !== retained)) {
      setPicked(undefined);
    }
  });

  useLayoutEffect(() => {
    if (!pending.current) return;
    const detail = pending.current;
    pending.current = null;
    options.onChange?.(detail);
  });

  function dismiss() {
    if (!presentation.active()) return;
    presentation.retire();
    setOpen(false);
    setTyped('');
    setActiveRow(undefined);
  }

  function commit(index: number) {
    const choice = committableOption(roster, index);
    if (!presentation.active() || !choice || options.disabled) return;
    dismiss();
    if (choice === selected) return;
    custom.withdraw();
    setPicked(choice.identity);
    const detail = { value: choice.value };
    pending.current = detail;
    options.onInput?.(detail);
  }

  function activate() {
    if (!options.disabled) setOpen(true);
  }

  return (
    <View style={{ direction, gap: tokens['ki-select-label-gap'] }}>
      <Text
        accessible={false}
        importantForAccessibility="no"
        accessibilityState={options.disabled ? { disabled: true } : undefined}
        style={{
          fontFamily: tokens['ki-typography-family-base'],
          fontSize: tokens[`${size}-label-font-size`],
          lineHeight: tokens[`${size}-label-line-height`],
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : tokens['ki-select-label-font-weight'],
          color:
            tokens[
              options.disabled
                ? 'ki-select-disabled-label-fg'
                : focused
                  ? 'ki-select-focus-label-fg'
                  : 'ki-select-rest-label-fg'
            ],
        }}
      >
        {options.label}
        {options.labelHint ? (
          <Text style={{ color: tokens['ki-select-label-hint-fg'] }}> {options.labelHint}</Text>
        ) : null}
      </Text>
      <Pressable
        ref={bindOpener}
        accessible={Platform.OS !== 'android' || !options.disabled}
        screenReaderFocusable={options.disabled && Platform.OS === 'android'}
        importantForAccessibility="yes"
        focusable={!options.disabled}
        accessibilityRole="combobox"
        accessibilityLabel={name}
        accessibilityHint={fieldHint(error ?? options.helpText)}
        accessibilityState={{ disabled: options.disabled, expanded: presented }}
        accessibilityValue={{ text }}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        disabled={options.disabled}
        onPress={activate}
        onAccessibilityTap={activate}
        style={({ pressed }) => {
          const state = options.disabled ? 'disabled' : focused || presented ? 'focus' : 'rest';
          return {
            minHeight: target,
            minWidth: Math.max(
              tokens['ki-control-size-touch'],
              tokens['ki-select-min-inline-size'],
            ),
            maxWidth: 'auto',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: tokens['ki-select-gap'],
            borderRadius: tokens[`${size}-radius`],
            paddingStart: tokens[`${size}-padding-inline`],
            paddingEnd: tokens[`${size}-padding-inline`],
            backgroundColor:
              pressed && !options.disabled
                ? formPressed(
                    tokens,
                    tokens[`ki-select-${state}-bg`],
                    tokens['ki-select-focus-bg'],
                    tokens['ki-surface-s0'],
                  )
                : tokens[`ki-select-${state}-bg`],
            borderColor: error
              ? tokens['ki-text-danger-high-em']
              : tokens[`ki-select-${state}-border`],
            borderWidth: tokens['ki-select-border-width'],
            outlineColor:
              focused && !options.disabled ? tokens['ki-select-focus-ring-color'] : undefined,
            outlineWidth:
              focused && !options.disabled ? tokens['ki-select-focus-ring-width'] : undefined,
            outlineOffset:
              focused && !options.disabled ? tokens['ki-select-focus-ring-offset'] : undefined,
          };
        }}
      >
        <Text
          style={{
            flexShrink: 1,
            fontFamily: tokens['ki-typography-family-base'],
            fontSize: tokens[`${size}-font-size`],
            lineHeight: tokens[`${size}-line-height`],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-select-font-weight'],
            color:
              tokens[
                options.disabled
                  ? 'ki-select-disabled-fg'
                  : !selected
                    ? 'ki-select-placeholder-fg'
                    : focused
                      ? 'ki-select-focus-fg'
                      : 'ki-select-rest-fg'
              ],
          }}
        >
          {text}
        </Text>
        <DecorativeGlyph
          name="chevron-down"
          size={tokens['ki-select-indicator-glyph-size']}
          ink={tokens[options.disabled ? 'ki-select-disabled-fg' : 'ki-select-rest-fg']}
          strokeWidth={tokens['ki-control-border-width']}
        />
      </Pressable>
      <FieldMessage error={error} help={options.helpText} />
      <PickerModal
        open={presented}
        label={name}
        closeLabel={options.closeLabel}
        opener={opener}
        initialFocus={initialRow}
        onClose={dismiss}
        panelStyle={{
          backgroundColor: tokens['ki-select-listbox-bg'],
          padding: tokens['ki-select-listbox-padding'],
          borderRadius: tokens['ki-select-listbox-radius'],
          boxShadow:
            Platform.OS === 'android' && Platform.Version < 28
              ? undefined
              : [...tokens['ki-select-listbox-shadow']],
        }}
        listStyle={{ maxHeight: tokens['ki-select-listbox-max-block-size'] }}
        header={
          roster.length > 0 && (
            <TextInput
              accessibilityLabel={name}
              value={typed}
              {...typeaheadFocus.events}
              onChangeText={(text) => {
                if (!presentation.active()) return;
                if (text === '') {
                  setTyped('');
                  setActiveRow(undefined);
                  return;
                }
                const index = typeaheadIndex(roster, text, highlight);
                setTyped(index < 0 ? '' : text);
                if (index >= 0) setActiveRow(roster[index]?.identity);
              }}
              onSubmitEditing={() => {
                if (presentation.active() && highlight >= 0)
                  focusOverlayTarget(targets.current.get(highlight));
              }}
              style={{
                ...typography['body-1'],
                color: tokens['ki-select-rest-fg'],
                backgroundColor: tokens['ki-select-rest-bg'],
                borderColor: tokens['ki-select-rest-border'],
                borderWidth: tokens['ki-select-border-width'],
                borderRadius: tokens['ki-select-radius'],
                minWidth: tokens['ki-control-size-touch'],
                minHeight: target,
                paddingStart: tokens['ki-select-padding-inline'],
                paddingEnd: tokens['ki-select-padding-inline'],
                ...typeaheadFocus.outline,
              }}
            />
          )
        }
      >
        {roster.map(({ child, identity }, index) => (
          <NativeOption.Provider
            key={identity}
            value={{
              surface: tokens['ki-select-listbox-bg'],
              selected: index === selectedIndex,
              highlighted: index === highlight,
              onActivate: () => {
                commit(index);
              },
              target: (node) => {
                if (node) targets.current.set(index, node);
                else targets.current.delete(index);
                if (index === first) initialRow.current = node;
              },
            }}
          >
            {child}
          </NativeOption.Provider>
        ))}
      </PickerModal>
    </View>
  );
}
