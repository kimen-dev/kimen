import { checkboxGroupConstraint } from '#kimen-shared/checkbox-group-constraints';
import { Children, isValidElement, useState } from 'react';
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
  const [local, setLocal] = useState<ReadonlyMap<React.Key | null, boolean>>(() => new Map());
  const [touched, setTouched] = useState(false);
  const custom = useFieldError(options.customError);
  const selected = roster.map(({ child, option }) => {
    if (options.provided.value) return options.value.includes(option.value ?? 'on');
    return option.controlled ? option.checked : (local.get(child.key) ?? option.checked);
  });
  const count = selected.filter(Boolean).length;
  const invalid = checkboxGroupConstraint(count, options.min, options.max);
  const error = options.disabled
    ? undefined
    : (custom.error ?? (touched && invalid ? options.errorText : undefined));

  return (
    <View style={{ direction, gap: tokens['ki-checkbox-group-gap'] }}>
      <FieldGroupLabel
        role="group"
        label={options.label}
        accessibilityLabel={fieldName(options.label, undefined, options.questionLabel)}
        hidden={options.labelHidden}
        disabled={options.disabled}
        hint={fieldHint(error ?? options.helpText)}
        style={{
          ...typography['body-1'],
          color: tokens[options.disabled ? 'ki-text-base-em' : 'ki-text-high-em'],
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
        }}
      >
        {roster.map(({ child, option }, index) => (
          <CheckboxOption.Provider
            key={child.key}
            value={{
              checked: selected[index] ?? false,
              disabled: options.disabled,
              onChange(next) {
                if (options.disabled || option.disabled) return;
                custom.withdraw();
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
