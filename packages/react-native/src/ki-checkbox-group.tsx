import { useAuthoredField, useFormDisabled } from './form-controller.js';
import type { ComponentRef } from 'react';
import { checkboxGroupConstraint } from '#kimen-shared/checkbox-group-constraints';
import { Children, isValidElement, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { fieldHint, FieldGroupLabel, FieldMessage, fieldName, useFieldError } from './field-ui.js';
import { resolveKiCheckboxGroupProps } from './generated/ki-checkbox-group.js';
import type { KiCheckboxGroupProps } from './generated/ki-checkbox-group.js';
import { resolveKiCheckboxProps } from './generated/ki-checkbox.js';
import type { KiCheckboxProps } from './generated/ki-checkbox.js';
import { CheckboxOption } from './checkbox-option.js';
import { KiCheckbox } from './ki-checkbox.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiCheckboxGroupChangeDetail,
  KiCheckboxGroupProps,
} from './generated/ki-checkbox-group.js';

export function KiCheckboxGroup(props: KiCheckboxGroupProps): ReactElement {
  const options = resolveKiCheckboxGroupProps(props);
  const { tokens, direction, boldText, typography } = useComponentTheme('ki-checkbox-group');
  const children = Children.toArray(options.children);
  const roster = children.flatMap((child) =>
    isValidElement<KiCheckboxProps>(child) && child.type === KiCheckbox
      ? [{ child, option: resolveKiCheckboxProps(child.props) }]
      : [],
  );
  const disabled = useFormDisabled(options.disabled);
  const initial = useRef(options.defaultValue);
  const target = useRef<ComponentRef<typeof View>>(null);
  const [local, setLocal] = useState<ReadonlyMap<React.Key | null, boolean>>(() => new Map());
  const [touched, setTouched] = useState(false);
  const custom = useFieldError(options.customError);
  const selected = roster.map(({ child, option }) => {
    if (options.provided.value) return options.value.includes(option.value ?? 'on');
    return option.controlled
      ? option.checked
      : (local.get(child.key) ??
          initial.current?.includes(option.value ?? 'on') ??
          option.defaultChecked ??
          option.checked);
  });
  const values = roster.flatMap(({ option }, index) =>
    selected[index] && !option.disabled ? [option.value ?? 'on'] : [],
  );
  const count = values.length;
  const invalid = checkboxGroupConstraint(count, options.min, options.max);
  const field = useAuthoredField({
    name: options.name,
    label: options.label,
    target,
    disabled,
    value: values,
    invalid: custom.error ?? (invalid ? (options.errorText ?? true) : false),
    reset: () => {
      setLocal(new Map());
      custom.withdraw();
      setTouched(false);
    },
  });
  const error = disabled
    ? undefined
    : (custom.error ?? field.error ?? (touched && invalid ? options.errorText : undefined));

  return (
    <View
      testID={options.testID}
      onLayout={field.onLayout}
      style={{ direction, gap: tokens['ki-checkbox-group-gap'] }}
    >
      <FieldGroupLabel
        target={target}
        role="group"
        label={options.label}
        accessibilityLabel={fieldName(options.label, undefined, options.questionLabel)}
        hidden={options.labelHidden}
        disabled={disabled}
        hint={fieldHint(error ?? options.helpText)}
        style={{
          ...typography['body-1'],
          color: tokens[disabled ? 'ki-text-base-em' : 'ki-text-supporting'],
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : typography['body-1'].fontWeight,
        }}
      />
      <View
        style={{
          direction,
          flexDirection: options.orientation === 'horizontal' ? 'row' : 'column',
          flexWrap: options.orientation === 'horizontal' ? 'wrap' : 'nowrap',
          gap: tokens['ki-checkbox-group-gap'],
          // Wider than the box-to-label gap, so each box reads with its own label.
          columnGap:
            options.orientation === 'horizontal'
              ? Math.max(tokens['ki-checkbox-group-gap'], tokens['ki-layout-spacing-3xl'])
              : tokens['ki-checkbox-group-gap'],
        }}
      >
        {roster.map(({ child, option }, index) => (
          <CheckboxOption.Provider
            key={child.key}
            value={{
              checked: selected[index] ?? false,
              disabled: disabled,
              named: Boolean(options.name),
              onChange(next) {
                if (disabled || option.disabled) return;
                custom.withdraw();
                field.clearError();
                setTouched(true);
                if (!options.provided.value) {
                  setLocal((previous) => new Map(previous).set(child.key, next));
                }
                options.onKiChange?.({
                  value: roster.flatMap(({ option }, otherIndex) =>
                    (index === otherIndex ? next : selected[otherIndex])
                      ? [option.value ?? 'on']
                      : [],
                  ),
                });
              },
            }}
          >
            {child}
          </CheckboxOption.Provider>
        ))}
      </View>
      <FieldMessage help={options.helpText} error={error} />
    </View>
  );
}
