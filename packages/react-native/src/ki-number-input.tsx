import { useAuthoredField, useFormDisabled, useKiForm } from './form-controller.js';
import type { ComponentRef } from 'react';
import '#kimen-glyph/minus';
import '#kimen-glyph/plus';
import { getIcon } from '#kimen-shared/icon-registry';
import {
  clampNumber,
  createNumberCodec,
  finiteNumber,
  numberBounds,
  stepNumber,
} from '#kimen-shared/number-input-numeric';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import type { AccessibilityActionInfo } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useAnnouncement } from './activity.js';
import { focusOutline } from './content-focus.js';
import { fieldHint, FieldMessage, useFieldError } from './field-ui.js';
import { resolveKiNumberInputProps } from './generated/ki-number-input.js';
import { useLocalizer } from './locale-text.js';
import type { KiNumberInputProps } from './generated/ki-number-input.js';
import { useComponentTheme } from './theme-context.js';

import { markInteractive } from './interactive-mark.js';
import { singleLineInput } from './single-line-input.js';

export type { KiNumberInputProps } from './generated/ki-number-input.js';

export function KiNumberInput(props: KiNumberInputProps): ReactElement {
  const options = resolveKiNumberInputProps(props);
  const localized = useLocalizer('ki-number-input');
  const invalidMessage = localized('invalidNumberMessage', options.invalidNumberMessage);
  const theme = useComponentTheme('ki-number-input');
  const { tokens, direction, boldText } = theme;
  const codec = useMemo(
    () => createNumberCodec(options.lang, options.format),
    [options.lang, options.format],
  );
  const initial = useRef(finiteNumber(options.defaultValue));
  const formTarget = useRef<ComponentRef<typeof TextInput>>(null);
  const [picked, setPicked] = useState(initial.current);
  const form = useKiForm();
  const hostOwned =
    Object.hasOwn(options, 'value') || (!form && options.defaultValue === undefined);
  const value = hostOwned ? finiteNumber(options.value) : picked;
  const [external, setExternal] = useState(value);
  const [draft, setDraft] = useState<string>();
  const [focused, setFocused] = useState(false);
  const [editStart, setEditStart] = useState<{ value: number | undefined }>();
  const [touched, setTouched] = useState(false);
  const [adjustment, setAdjustment] = useState<string>();
  const [submitPending, setSubmitPending] = useState(false);
  const custom = useFieldError(options.customError);
  const candidate = draft === undefined ? value : codec.parse(draft);
  if (value !== external) {
    setExternal(value);
    if (draft === undefined || candidate !== value) {
      setDraft(undefined);
      setEditStart(undefined);
    }
  }
  useAnnouncement(adjustment);
  const disabled = useFormDisabled(options.disabled);
  const [min, max] = numberBounds(options.min, options.max);
  const invalid = candidate === undefined && Boolean(draft?.trim());
  const outsideRange =
    candidate !== undefined &&
    ((min !== undefined && candidate < min) || (max !== undefined && candidate > max));
  const message =
    touched && invalid
      ? (fieldHint(options.errorText) ?? invalidMessage)
      : touched && options.required && candidate === undefined
        ? options.errorText?.trim()
        : undefined;
  const field = useAuthoredField({
    name: options.name,
    label: options.label,
    disabled,
    target: formTarget,
    value: outsideRange ? undefined : candidate,
    invalid:
      custom.error ??
      (invalid || outsideRange
        ? (options.errorText ?? invalidMessage)
        : options.required && candidate === undefined
          ? (options.errorText ?? true)
          : false),
    reset: () => {
      if (!hostOwned) setPicked(initial.current);
      setDraft(undefined);
      setEditStart(undefined);
      setTouched(false);
      setAdjustment(undefined);
      custom.withdraw();
    },
  });
  useLayoutEffect(() => {
    if (!submitPending) return;
    setSubmitPending(false);
    if (!disabled) void field.submitOnEditing?.();
  }, [submitPending, disabled, field.submitOnEditing]);
  const error = disabled ? undefined : (custom.error ?? field.error ?? message);
  const display = candidate === undefined ? undefined : codec.display(candidate);
  const text =
    draft ?? (value === undefined ? '' : focused ? codec.edit(value) : codec.display(value));
  const decrease = stepNumber(candidate, options.step, -1, min, max);
  const increase = stepNumber(candidate, options.step, 1, min, max);
  const canDecrease =
    !disabled &&
    decrease !== candidate &&
    (min === undefined || candidate === undefined || candidate > min);
  const canIncrease =
    !disabled &&
    increase !== candidate &&
    (max === undefined || candidate === undefined || candidate < max);
  const [focusedStepper, setFocusedStepper] = useState<boolean>();
  const [pressedStepper, setPressedStepper] = useState<boolean>();
  const target = tokens['ki-control-size-touch'];
  const actions: AccessibilityActionInfo[] = [];
  if (canDecrease) actions.push({ name: 'decrement' });
  if (canIncrease) actions.push({ name: 'increment' });

  function edit(next: string): void {
    if (disabled || next === text) return;
    custom.withdraw();
    field.clearError();
    setDraft(next);
    setEditStart((start) => start ?? { value });
    setAdjustment(undefined);
    options.onInput?.({ value: codec.parse(next) });
  }

  function commit(blur = true): void {
    if (blur) setFocused(false);
    if (disabled) return;
    setTouched(true);
    if (!editStart) return;
    setEditStart(undefined);
    const clamped = clampNumber(candidate, min, max);
    setDraft(invalid ? draft : undefined);
    if (clamped !== undefined && clamped !== candidate) {
      const template =
        clamped === min
          ? localized('minimumMessage', options.minimumMessage)
          : localized('maximumMessage', options.maximumMessage);
      const adjusted = codec.display(clamped);
      setAdjustment(template.replaceAll('{value}', () => adjusted));
      options.onInput?.({ value: clamped });
    }
    if (!hostOwned && !invalid) setPicked(clamped);
    if (clamped !== editStart.value) options.onChange?.({ value: clamped });
  }

  function step(next: number, available: boolean): void {
    if (!available) return;
    setEditStart(undefined);
    custom.withdraw();
    field.clearError();
    setDraft(undefined);
    setAdjustment(undefined);
    if (!hostOwned) setPicked(next);
    options.onInput?.({ value: next });
    options.onChange?.({ value: next });
  }

  function stepper(up: boolean): ReactElement {
    const [buttonLabel, next, available] = up
      ? ([localized('increaseLabel', options.increaseLabel), increase, canIncrease] as const)
      : ([localized('decreaseLabel', options.decreaseLabel), decrease, canDecrease] as const);
    const label = buttonLabel.replaceAll('{label}', () => options.label.trim()).trim();
    const glyph = getIcon(up ? 'plus' : 'minus');
    const pressed = available && pressedStepper === up;
    const ink =
      tokens[
        available
          ? pressed
            ? 'ki-number-input-stepper-hover-fg'
            : 'ki-number-input-stepper-fg'
          : 'ki-number-input-stepper-disabled-fg'
      ];
    const glyphSize = tokens['ki-typography-size-body'];
    const activate = () => {
      step(next, available);
    };
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !available }}
        disabled={!available}
        focusable={available}
        onFocus={() => {
          setFocusedStepper(up);
        }}
        onBlur={() => {
          setFocusedStepper(undefined);
        }}
        onPress={activate}
        onPressIn={() => {
          if (available) setPressedStepper(up);
        }}
        onPressOut={() => {
          setPressedStepper(undefined);
        }}
        onAccessibilityTap={activate}
        style={{
          minWidth: target,
          minHeight: target,
          justifyContent: 'center',
          alignItems: 'center',
          paddingStart: tokens['ki-number-input-stepper-padding-inline'],
          paddingEnd: tokens['ki-number-input-stepper-padding-inline'],
          backgroundColor:
            tokens[pressed ? 'ki-number-input-stepper-hover-bg' : 'ki-number-input-stepper-bg'],
          transform:
            pressed && !theme.reducedMotion
              ? [{ scale: tokens['ki-motion-scale-pressed'] }]
              : undefined,
          ...focusOutline(tokens, available && focusedStepper === up),
        }}
      >
        {glyph && (
          <SvgXml
            xml={`<svg viewBox="0 0 24 24">${glyph}</svg>`}
            accessible={false}
            width={glyphSize}
            height={glyphSize}
            color={ink}
            stroke={ink}
            fill="none"
            strokeWidth={tokens['ki-control-border-width']}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </Pressable>
    );
  }

  const fieldInk =
    tokens[
      disabled
        ? 'ki-number-input-field-disabled-fg'
        : focused
          ? 'ki-number-input-field-focus-fg'
          : 'ki-number-input-field-fg'
    ];
  const fieldBg =
    tokens[
      disabled
        ? 'ki-number-input-field-disabled-bg'
        : focused
          ? 'ki-number-input-field-focus-bg'
          : 'ki-number-input-field-bg'
    ];
  const fieldBorder =
    tokens[
      disabled
        ? 'ki-number-input-field-disabled-border'
        : error
          ? 'ki-number-input-field-invalid-border'
          : 'ki-number-input-field-border'
    ];
  const unit = options.unit?.trim();

  return (
    <View testID={options.testID} style={{ direction, gap: tokens['ki-number-input-label-gap'] }}>
      {!options.labelHidden && (
        <Text
          accessibilityState={disabled ? { disabled } : undefined}
          style={{
            ...theme.typography['body-1'],
            color: tokens[disabled ? 'ki-text-base-em' : 'ki-text-supporting'],
            fontSize: tokens['ki-number-input-label-font-size'],
            lineHeight: tokens['ki-number-input-label-line-height'],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-number-input-label-font-weight'],
          }}
        >
          {options.label}
        </Text>
      )}
      <View
        style={{
          direction,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          borderRadius: tokens['ki-number-input-radius'],
          borderColor: fieldBorder,
          backgroundColor: fieldBg,
          borderStartWidth: tokens['ki-number-input-border-inline-width'],
          borderEndWidth: tokens['ki-number-input-border-inline-width'],
          borderTopWidth: tokens['ki-number-input-border-block-start-width'],
          borderBottomWidth: tokens['ki-number-input-border-block-end-width'],
          minHeight: Math.max(target, tokens['ki-number-input-height']),
          ...focusOutline(tokens, focused && !disabled),
        }}
      >
        {options.steppers && stepper(false)}
        <TextInput
          ref={formTarget}
          onLayout={field.onLayout}
          accessibilityLabel={options.label}
          accessibilityRole="adjustable"
          accessibilityHint={fieldHint(error ?? options.helpText, unit)}
          accessibilityState={{ disabled }}
          accessibilityValue={{
            ...(min === undefined ? {} : { min }),
            ...(max === undefined ? {} : { max }),
            ...(candidate === undefined ? {} : { now: candidate }),
            text: display === undefined ? text : unit ? `${display} ${unit}` : display,
          }}
          accessibilityActions={actions}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'increment') step(increase, canIncrease);
            if (nativeEvent.actionName === 'decrement') step(decrease, canDecrease);
          }}
          editable={!disabled}
          focusable={!disabled}
          keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
          submitBehavior={field.submitOnEditing ? 'submit' : 'blurAndSubmit'}
          onChangeText={edit}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            commit();
          }}
          onSubmitEditing={
            field.submitOnEditing && !disabled
              ? () => {
                  commit(false);
                  setSubmitPending(true);
                }
              : undefined
          }
          value={text}
          style={{
            ...theme.typography['body-1'],
            direction,
            writingDirection: direction,
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : theme.typography['body-1'].fontWeight,
            fontSize:
              tokens[
                theme.density === 'touch'
                  ? 'ki-number-input-font-size-touch'
                  : 'ki-number-input-font-size'
              ],
            lineHeight: tokens['ki-number-input-line-height'],
            color: fieldInk,
            paddingStart: tokens['ki-number-input-padding-inline'],
            paddingEnd: tokens['ki-number-input-padding-inline'],
            minHeight: Math.max(
              target,
              tokens['ki-number-input-line-height'] * theme.fontScale +
                2 * tokens['ki-layout-spacing-xxs'],
            ),
            minWidth: target,
            flex: 1,
            ...singleLineInput(),
          }}
        />
        {unit && (
          <Text
            style={{
              ...theme.typography['body-1'],
              flexShrink: 1,
              maxWidth: `${String(100 / 3)}%`,
              backgroundColor: tokens['ki-number-input-unit-bg'],
              color: tokens['ki-number-input-unit-fg'],
            }}
          >
            {unit}
          </Text>
        )}
        {options.steppers && stepper(true)}
      </View>
      {adjustment && (
        <Text style={{ ...theme.typography['caption-2'], color: tokens['ki-text-supporting'] }}>
          {adjustment}
        </Text>
      )}
      <FieldMessage help={options.helpText} error={error} />
    </View>
  );
}

markInteractive(KiNumberInput);
