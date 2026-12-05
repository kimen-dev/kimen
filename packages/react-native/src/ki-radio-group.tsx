import { useAuthoredField, useFormDisabled, useKiForm } from './form-controller.js';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import { Children, isValidElement } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { directions, useDirectionalFocus } from './directional-focus.js';
import { fieldHint, FieldGroupLabel, FieldMessage, fieldName, useFieldError } from './field-ui.js';
import { resolveKiRadioGroupProps } from './generated/ki-radio-group.js';
import type { KiRadioGroupProps } from './generated/ki-radio-group.js';
import { resolveKiRadioProps } from './generated/ki-radio.js';
import type { KiRadioProps } from './generated/ki-radio.js';
import { RadioOption } from './radio-option.js';
import { KiRadio } from './ki-radio.js';
import { useComponentTheme } from './theme-context.js';

export type { KiRadioGroupProps } from './generated/ki-radio-group.js';

export function KiRadioGroup(props: KiRadioGroupProps): ReactElement {
  const options = resolveKiRadioGroupProps(props);
  const { tokens, direction, boldText, typography } = useComponentTheme('ki-radio-group');
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef(options.defaultValue ?? '');
  const target = useRef<ComponentRef<typeof View>>(null);
  const [picked, setPicked] = useState(initial.current);
  const form = useKiForm();
  const hostOwned = options.provided.value || (!form && options.defaultValue === undefined);
  const value = hostOwned ? options.value : picked;
  const custom = useFieldError(options.customError);
  const { targets, record } = useDirectionalFocus();
  const roster = Children.toArray(options.children).flatMap((child) =>
    isValidElement<KiRadioProps>(child) && child.type === KiRadio
      ? [{ child, option: resolveKiRadioProps(child.props) }]
      : [],
  );
  const selected =
    value === ''
      ? null
      : rovingFocusIndex(roster, -1, 'first', {
          isFocusable: ({ option }) => option.value === value,
        });
  const option = selected === null ? undefined : roster[selected]?.option;
  const field = useAuthoredField({
    name: options.name,
    label: options.label,
    disabled,
    target,
    value: option?.disabled ? undefined : option?.value,
    invalid: custom.error ?? (options.required && !option ? (options.errorText ?? true) : false),
    reset: () => {
      if (!hostOwned) setPicked(initial.current);
      custom.withdraw();
    },
  });
  const error = disabled ? undefined : (custom.error ?? field.error);
  const labelHint = fieldHint(options.labelHint);
  const enabled = ({ option }: (typeof roster)[number]) => !disabled && !option.disabled;
  function adjacent(i: number, intent: 'previous' | 'next') {
    const next = rovingFocusIndex(roster, i, intent, { isFocusable: enabled, wrap: true });
    const key = next === null ? null : roster[next]?.child.key;
    return key && key !== roster[i]?.child.key ? targets.get(key) : undefined;
  }

  return (
    <View onLayout={field.onLayout} style={{ direction, gap: tokens['ki-radio-group-gap'] }}>
      <FieldGroupLabel
        target={target}
        role="radiogroup"
        label={options.label}
        accessibilityLabel={fieldName(
          options.label,
          options.requiredInstruction,
          options.questionLabel,
        )}
        hidden={options.labelHidden}
        disabled={disabled}
        labelDetailGap={tokens['ki-radio-group-label-hint-gap']}
        labelDetail={
          labelHint ? (
            <Text
              accessible={false}
              importantForAccessibility="no"
              style={{ ...typography['caption-1'], color: tokens['ki-radio-group-label-hint-fg'] }}
            >
              {labelHint}
            </Text>
          ) : undefined
        }
        hint={fieldHint(
          options.requiredInstruction ? undefined : labelHint,
          error ?? options.helpText,
        )}
        style={{
          fontFamily: tokens['ki-typography-family-base'],
          fontSize: tokens['ki-radio-group-label-font-size'],
          lineHeight: tokens['ki-radio-group-label-line-height'],
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : tokens['ki-radio-group-label-font-weight'],
          color: disabled ? tokens['ki-text-base-em'] : tokens['ki-text-high-em'],
        }}
      />
      {roster.map(({ child, option }, index) => (
        <RadioOption.Provider
          key={child.key}
          value={{
            size: options.size,
            checked: index === selected,
            disabled,
            targetKey: String(child.key),
            recordTarget: record,
            navigation: directions(
              adjacent(index, 'previous'),
              adjacent(index, 'next'),
              direction === 'rtl',
              true,
            ),
            select() {
              if (index === selected || disabled || option.disabled) return;
              custom.withdraw();
              field.clearError();
              if (!hostOwned) setPicked(option.value);
              options.onChange?.({ value: option.value });
            },
          }}
        >
          {child}
        </RadioOption.Provider>
      ))}
      <FieldMessage help={options.helpText} error={error} />
    </View>
  );
}
