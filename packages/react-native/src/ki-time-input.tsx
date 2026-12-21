import '#kimen-glyph/check';
import '#kimen-glyph/clock';
import {
  committedTime,
  createTimeLocale,
  parseCanonicalTime,
  timeBounds,
  timeConstraint,
  timeHighlight,
  timeSlots,
} from '#kimen-shared/ki-time-input-time';
import { useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { DecorativeGlyph } from './decorative-glyph.js';
import { useFormDisabled } from './form-controller.js';
import { resolveKiFormProps } from './generated/ki-form.js';
import { fieldHint } from './field-ui.js';
import { resolveKiTimeInputProps } from './generated/ki-time-input.js';
import type { KiTimeInputProps } from './generated/ki-time-input.js';
import { markInteractive } from './interactive-mark.js';
import { useLocalizer } from './locale-text.js';
import { nativeContent } from './native-content.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { PickerChoice } from './picker-choice.js';
import { PickerField } from './picker-field.js';
import { usePickerField } from './picker-field-state.js';
import { PickerModal } from './picker-modal.js';
import { usePickerPresentation } from './picker-presentation.js';
import { useComponentTheme } from './theme-context.js';

export type { KiTimeInputProps, KiTimeInputChangeDetail } from './generated/ki-time-input.js';

const { closeLabel: defaultCloseLabel, invalidTimeText: defaultInvalidTimeText } =
  resolveKiTimeInputProps({ label: '' });

/** Collects a local time with text entry and a scrollable list of suggestions. */
export function KiTimeInput(props: KiTimeInputProps): ReactElement {
  const options = resolveKiTimeInputProps(props);
  const localized = useLocalizer('ki-time-input');
  const localizeForm = useLocalizer('ki-form');
  const disabled = useFormDisabled(options.disabled);
  const requiredInstruction = options.required
    ? localizeForm('requiredFieldLabel', resolveKiFormProps({}).requiredFieldLabel)
    : undefined;
  const { tokens, typography } = useComponentTheme('ki-time-input', 'ki-input');
  const locale = useMemo(() => createTimeLocale(options.lang), [options.lang]);
  const bounds = timeBounds(options.min, options.max);
  const opener = useRef<OverlayFocusTarget>(null);
  const shell = useRef<OverlayFocusTarget>(null);
  const initial = useRef<OverlayFocusTarget>(null);
  const [open, setOpen] = useState(false);
  const [enabled, setEnabled] = useState(!disabled);
  if (enabled === disabled) {
    setEnabled(!disabled);
    if (disabled) setOpen(false);
  }

  function canonical(text: string, minutes: number | undefined) {
    const issue = timeConstraint(text, minutes, false, options.min, options.max);
    return issue ? undefined : committedTime(minutes);
  }
  const field = usePickerField(
    { ...options, disabled },
    {
      invalid: localized(
        'invalidTimeText',
        fieldHint(options.invalidTimeText) ?? defaultInvalidTimeText,
      ),
      parse: (text) => canonical(text, locale.parse(text)),
      normalize: (value) => canonical(value, parseCanonicalTime(value)),
      format(value) {
        const minutes = parseCanonicalTime(value);
        return minutes === undefined ? value : locale.format(minutes);
      },
    },
    () => {
      setOpen(false);
    },
  );

  const slots = timeSlots(bounds, options.step);
  const visible = open && !disabled && slots.length > 0;
  const presentation = usePickerPresentation(visible);
  const initialIndex = timeHighlight(slots, locale.parse(field.text), false);
  const selected = parseCanonicalTime(field.value);
  const selectedFill = tokens['ki-time-input-selected-bg'];
  const selectedInk = tokens['ki-time-input-selected-fg'];

  function dismiss() {
    if (!presentation.active()) return;
    presentation.retire();
    setOpen(false);
  }
  function select(minutes: number) {
    if (!presentation.active() || disabled) return;
    dismiss();
    field.commit(committedTime(minutes));
  }
  function edit(value: string) {
    // A compact four-digit entry shares the same canonical parser as pasted HH:mm.
    field.edit(/^\d{4}$/u.test(value) ? `${value.slice(0, 2)}:${value.slice(2)}` : value);
  }

  return (
    <>
      <PickerField
        testID={options.testID}
        label={options.label}
        labelHidden={options.labelHidden}
        triggerLabel={localized('pickerLabel', options.pickerLabel)}
        help={fieldHint(options.helpText, options.timeZone)}
        error={field.error}
        disabled={disabled}
        requiredInstruction={requiredInstruction}
        expanded={visible}
        text={field.text}
        glyph="clock"
        opener={opener}
        shell={shell}
        target={field.target}
        editor={field.editor}
        onLayout={field.onLayout}
        start={nativeContent(options.start, {
          ...typography['body-1'],
          color: tokens['ki-text-med-em'],
        })}
        onEdit={edit}
        onOpen={() => {
          if (!disabled && slots.length > 0) setOpen(true);
        }}
        onBlur={() => {
          if (!visible) field.commitText();
        }}
      />
      <PickerModal
        open={visible}
        label={localized('listLabel', options.listLabel)}
        closeLabel={localized('closeLabel', options.closeLabel)}
        opener={opener}
        anchor={shell}
        initialFocus={initial}
        focusInitial={(target, list) => {
          const content = list?.getInnerViewRef();
          if (!list || !content || initial.current !== target) {
            focusOverlayTarget(target);
            return;
          }
          target.measureLayout(
            content,
            (_x, y) => {
              if (initial.current !== target) return;
              list.scrollTo({ y, animated: false });
              focusOverlayTarget(target);
            },
            () => {
              if (initial.current === target) focusOverlayTarget(target);
            },
          );
        }}
        onClose={dismiss}
        closeAction={(target) => (
          <PickerChoice
            label={localized('closeLabel', options.closeLabel)}
            fallbackName={localized('closeLabel', defaultCloseLabel)}
            target={target}
            onSelect={dismiss}
          />
        )}
      >
        {visible &&
          slots.map((minutes, index) => (
            <PickerChoice
              key={minutes}
              role="option"
              label={locale.format(minutes)}
              selected={selected === minutes}
              selectedFill={selectedFill}
              selectedInk={selectedInk}
              target={index === initialIndex ? initial : null}
              onSelect={() => {
                select(minutes);
              }}
              mark={
                selected === minutes ? (
                  <DecorativeGlyph
                    name="check"
                    size={tokens['ki-glyph-size-sm']}
                    ink={selectedInk}
                    strokeWidth={tokens['ki-glyph-stroke-width']}
                  />
                ) : undefined
              }
            />
          ))}
      </PickerModal>
    </>
  );
}
markInteractive(KiTimeInput);
