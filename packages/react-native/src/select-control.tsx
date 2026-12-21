import '#kimen-glyph/chevron-down';
import { openHighlight } from '#kimen-shared/ki-select-keyboard';
import {
  committableOption,
  reconcileSelection,
  selectRequest,
  selectValueMissing,
} from '#kimen-shared/ki-select-selection';
import { typeaheadIndex } from '#kimen-shared/typeahead';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import type { TextProps } from 'react-native';

import { ChoiceRow } from './choice-row.js';
import { composeRefs } from './compose-refs.js';
import { useFocusOutline } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { formPressed } from './form-contrast.js';
import { fieldHint, FieldMessage, fieldName, useFieldError } from './field-ui.js';
import { useAuthoredField, useFormDisabled } from './form-controller.js';
import type { resolveKiSelectProps } from './generated/ki-select.js';
import type { OptionContext } from './option-context.js';
import { OptionGroupHeading } from './option-group-heading.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { overlayTextRuns } from './overlay-text.js';
import { PickerModal } from './picker-modal.js';
import { usePickerPresentation } from './picker-presentation.js';
import { useLocalizer } from './locale-text.js';
import { usePointerHover } from './pointer-hover.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';
import { singleLineInput } from './single-line-input.js';

export interface OptionRow {
  identity: string;
  label: string;
  accessibleLabel: string | undefined;
  content?: ReactNode;
  hideCaption?: boolean | undefined;
  renderCaption?: ((props: TextProps) => ReactElement) | undefined;
  render?: (presentation: OptionContext) => ReactElement;
  value: string;
  disabled: boolean;
}

/** What the picker paints in order: rows, group headings and rules between them. */
export type ListEntry =
  | { kind: 'option'; identity: string }
  | { kind: 'heading'; key: string; label: string }
  | { kind: 'separator'; key: string };

export function SelectControl({
  options,
  roster,
  outline,
  schemaOwned = false,
}: {
  options: ReturnType<typeof resolveKiSelectProps>;
  roster: readonly OptionRow[];
  outline?: readonly ListEntry[];
  schemaOwned?: boolean;
}): ReactElement {
  const { tokens, typography, direction, boldText } = useComponentTheme('ki-select');
  const optionTokens = useThemeContext().value.tokens;
  const localized = useLocalizer('ki-select');
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef(options.defaultValue);
  const opener = useRef<ComponentRef<typeof View>>(null);
  const externalOpener = options.openerRef;
  const bindOpener = useMemo(() => composeRefs(opener, externalOpener), [externalOpener]);
  const initialRow = useRef<ComponentRef<typeof View>>(null);
  const targets = useRef(new Map<number, ComponentRef<typeof View>>());
  const controlledValue = options.provided.value ? options.value : undefined;
  const [model, setModel] = useState(() => ({
    controlledValue,
    state: selectRequest<OptionRow['identity']>(controlledValue ?? initial.current),
  }));
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const { hovered, pointer } = usePointerHover();
  const typeaheadFocus = useFocusOutline();
  const [typed, setTyped] = useState('');
  const [activeRow, setActiveRow] = useState<OptionRow['identity']>();
  const pending = useRef<{ value: string }>(null);
  const custom = useFieldError(options.customError);
  const request =
    model.controlledValue === controlledValue
      ? model.state
      : selectRequest(controlledValue, model.state, roster);
  const { state: selection, option: selected } = reconcileSelection(
    roster,
    request,
    controlledValue,
  );
  if (model.state !== selection || model.controlledValue !== controlledValue) {
    setModel({ controlledValue, state: selection });
  }
  const selectedIndex = selected ? roster.indexOf(selected) : -1;
  const first = openHighlight(roster, selectedIndex);
  const match = roster.findIndex(({ identity, disabled }) => identity === activeRow && !disabled);
  const highlight = match < 0 ? first : match;
  const presented = open && !disabled;
  const visual = disabled
    ? 'disabled'
    : focused || presented
      ? 'focus'
      : hovered
        ? 'hover'
        : 'rest';
  const presentation = usePickerPresentation(presented);
  const text = selected ? selected.label || selected.content : options.placeholder;
  const field = useAuthoredField(
    {
      name: options.name,
      label: options.label,
      target: opener,
      disabled,
      value: selected?.value,
      invalid:
        custom.error ??
        (selectValueMissing(options.required, selected?.value ?? null)
          ? (options.errorText ?? true)
          : false),
      reset: () => {
        dismiss();
        pending.current = null;
        if (controlledValue === undefined)
          setModel({ controlledValue, state: selectRequest(initial.current) });
        custom.withdraw();
      },
    },
    !schemaOwned,
  );
  const error = disabled ? undefined : (custom.error ?? field.error);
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
    if (disabled && open) {
      setOpen(false);
      setTyped('');
      setActiveRow(undefined);
    }
  }, [open, disabled]);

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
    if (!presentation.active() || !choice || disabled) return;
    dismiss();
    if (choice === selected) return;
    custom.withdraw();
    field.clearError();
    setModel({ controlledValue, state: { identity: choice.identity } });
    const detail = { value: choice.value };
    pending.current = detail;
    options.onInput?.(detail);
  }

  function activate() {
    if (!disabled) setOpen(true);
  }

  const captionProps = {
    accessibilityElementsHidden: selected?.hideCaption,
    importantForAccessibility: selected?.hideCaption ? ('no-hide-descendants' as const) : undefined,
    style: {
      flexShrink: 1,
      fontFamily: tokens['ki-typography-family-base'],
      fontSize: tokens[`${size}-font-size`],
      lineHeight: tokens[`${size}-line-height`],
      fontWeight: boldText
        ? tokens['ki-typography-weight-body-bold']
        : tokens['ki-select-font-weight'],
      color:
        tokens[
          disabled
            ? 'ki-select-disabled-fg'
            : !selected
              ? 'ki-select-placeholder-fg'
              : (`ki-select-${visual}-fg` as const)
        ],
    },
    children: text,
  };

  const rows = roster.map((choice, index) => {
    const presentation: OptionContext = {
      label: choice.hideCaption ? `${options.label} ${String(index + 1)}` : choice.accessibleLabel,
      children: choice.content ?? choice.label,
      hideCaption: choice.hideCaption,
      surface: tokens['ki-select-listbox-bg'],
      selected: index === selectedIndex,
      selectedFill: optionTokens['ki-option-selected-bg'] ?? tokens['ki-surface-primary-low-em'],
      selectedInk: optionTokens['ki-option-selected-fg'] ?? tokens['ki-text-high-em'],
      // Opening highlights the current option; with nothing chosen, only a
      // typed match is active, so the first row does not look chosen.
      highlighted: index === highlight && (selectedIndex >= 0 || activeRow !== undefined),
      onActivate: () => {
        commit(index);
      },
      target: (node) => {
        if (node) targets.current.set(index, node);
        else targets.current.delete(index);
        if (index === first) initialRow.current = node;
      },
    };
    return (
      choice.render?.(presentation) ?? (
        <ChoiceRow key={choice.identity} disabled={choice.disabled} {...presentation} />
      )
    );
  });
  // Group headings and rules sit between the rows the outline places. Without
  // an outline the rows stand alone, as in a flat list.
  const painted = outline
    ? outline.flatMap((entry) => {
        if (entry.kind === 'option') {
          const row = rows[roster.findIndex(({ identity }) => identity === entry.identity)];
          return row ? [row] : [];
        }
        return entry.kind === 'heading'
          ? [<OptionGroupHeading key={entry.key} label={entry.label} />]
          : [
              <View
                key={entry.key}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={{
                  height: tokens['ki-select-separator-thickness'],
                  marginVertical: tokens['ki-select-separator-margin-block'],
                  backgroundColor: tokens['ki-select-separator-color'],
                }}
              />,
            ];
      })
    : rows;

  return (
    <View testID={options.testID} style={{ direction, gap: tokens['ki-select-label-gap'] }}>
      {!options.labelHidden && (
        <Text
          accessible={false}
          accessibilityState={options.disabled ? { disabled: true } : undefined}
          importantForAccessibility="no"
          style={{
            fontFamily: tokens['ki-typography-family-base'],
            fontSize: tokens[`${size}-label-font-size`],
            lineHeight: tokens[`${size}-label-line-height`],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-select-label-font-weight'],
            color: tokens[`ki-select-${visual}-label-fg`],
          }}
        >
          {options.label}
          {options.labelHint ? (
            <Text style={{ color: tokens['ki-select-label-hint-fg'] }}> {options.labelHint}</Text>
          ) : null}
        </Text>
      )}
      <Pressable
        ref={bindOpener}
        {...pointer}
        onLayout={field.onLayout}
        accessible={Platform.OS !== 'android' || !disabled}
        screenReaderFocusable={disabled && Platform.OS === 'android'}
        importantForAccessibility="yes"
        focusable={!disabled}
        accessibilityRole="combobox"
        accessibilityLabel={name}
        accessibilityHint={fieldHint(error ?? options.helpText)}
        accessibilityState={{ disabled: disabled, expanded: presented }}
        accessibilityValue={{
          text: selected ? selected.accessibleLabel : options.placeholder,
        }}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        disabled={disabled}
        onPress={activate}
        onAccessibilityTap={activate}
        style={({ pressed }) => {
          const state = pressed && visual === 'hover' ? 'rest' : visual;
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
              pressed && !disabled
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
            borderTopWidth: tokens['ki-select-border-block-start-width'],
            borderBottomWidth: tokens['ki-select-border-block-end-width'],
            borderStartWidth: tokens['ki-select-border-inline-start-width'],
            borderEndWidth: tokens['ki-select-border-inline-end-width'],
            boxShadow:
              Platform.OS === 'android' && Platform.Version < 28
                ? undefined
                : [
                    ...tokens['ki-effect-component-secondary-default-shadow'],
                    ...(error
                      ? tokens['ki-focus-danger']
                      : focused && !disabled
                        ? tokens['ki-select-focus-ring-shadow']
                        : []),
                  ],
            outlineColor: focused && !disabled ? tokens['ki-select-focus-ring-color'] : undefined,
            outlineWidth: focused && !disabled ? tokens['ki-select-focus-ring-width'] : undefined,
            outlineOffset: focused && !disabled ? tokens['ki-select-focus-ring-offset'] : undefined,
          };
        }}
      >
        {selected?.renderCaption?.(captionProps) ?? <Text {...captionProps} />}
        {/* The date picker's glyph size: the web's 8px CSS box is too small for a drawn glyph. */}
        <DecorativeGlyph
          name="chevron-down"
          size={tokens['ki-glyph-size-md']}
          ink={tokens[disabled ? 'ki-select-disabled-fg' : 'ki-select-rest-fg']}
          strokeWidth={tokens['ki-glyph-stroke-width']}
        />
      </Pressable>
      <FieldMessage error={error} help={options.helpText} />
      <PickerModal
        open={presented}
        label={name}
        closeLabel={localized('closeLabel', options.closeLabel)}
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
              // The field's label names what the filter matches.
              placeholder={options.label}
              placeholderTextColor={tokens['ki-select-placeholder-fg']}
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
                minHeight: target,
                minWidth: tokens['ki-control-size-touch'],
                paddingStart: tokens['ki-select-padding-inline'],
                paddingEnd: tokens['ki-select-padding-inline'],
                ...typeaheadFocus.outline,
                ...singleLineInput(),
              }}
            />
          )
        }
      >
        {painted}
        {options.footer != null && (
          // A note, not a row: spoken as plain text and never focused or chosen.
          <View
            style={{
              paddingStart: tokens['ki-layout-spacing-sm'],
              paddingEnd: tokens['ki-layout-spacing-sm'],
              paddingVertical: tokens['ki-select-footer-padding-block'],
            }}
          >
            {overlayTextRuns(options.footer).map((run, index) =>
              typeof run === 'string' ? (
                <Text
                  key={index}
                  style={{
                    color: tokens['ki-select-footer-fg'],
                    fontFamily: tokens['ki-typography-family-base'],
                    fontSize: tokens['ki-select-footer-font-size'],
                    lineHeight: tokens['ki-select-footer-line-height'],
                  }}
                >
                  {run}
                </Text>
              ) : (
                run.node
              ),
            )}
          </View>
        )}
      </PickerModal>
    </View>
  );
}
