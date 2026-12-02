import { schemaChoices, schemaFieldError } from '#kimen-shared/ki-form-schema';
import type { KiFormField, Scalar, SchemaErrorLabels } from '#kimen-shared/ki-form-schema';
import { useRef, useState } from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { Switch, Text, TextInput, View } from 'react-native';

import { FieldMessage, fieldName } from './field-ui.js';
import { useKiFormField } from './form-controller.js';
import { KiOption } from './ki-option.js';
import { KiSelect } from './ki-select.js';
import { useComponentTheme } from './theme-context.js';

interface SchemaFieldProps {
  readonly name: string;
  readonly field: KiFormField;
  readonly required: boolean;
  readonly draft: Scalar | undefined;
  readonly requiredLabel: string;
  readonly chooseLabel: string;
  readonly errorLabels: SchemaErrorLabels;
  readonly submitOnEnter: boolean;
  readonly onEdit: (value: Scalar) => void;
}

export function FormSchemaField({
  name,
  field,
  required,
  draft,
  requiredLabel,
  chooseLabel,
  errorLabels,
  submitOnEnter,
  onEdit,
}: SchemaFieldProps): ReactElement {
  const { tokens, typography } = useComponentTheme();
  const target = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const label = field.title ?? name;
  const choices = schemaChoices(field);
  const numeric = field.type === 'number' || field.type === 'integer';
  const empty = draft === undefined || draft === '';
  const count = empty ? undefined : numeric ? Number(draft) : undefined;
  const value =
    field.type === 'boolean'
      ? draft === true
      : count !== undefined && Number.isFinite(count)
        ? count
        : draft;
  const { error, submit } = useKiFormField({
    name,
    label,
    value,
    target,
    validate() {
      if (
        (required && empty) ||
        (count !== undefined &&
          (!Number.isFinite(count) ||
            (field.minimum !== undefined && count < field.minimum) ||
            (field.maximum !== undefined && count > field.maximum)))
      )
        return requiredLabel;
      return schemaFieldError(field, draft, errorLabels);
    },
  });
  const ink = tokens['ki-text-high-em'];

  if (choices) {
    return (
      <KiSelect
        label={label}
        name={name}
        openerRef={target}
        required={required}
        placeholder={chooseLabel}
        {...(field.description !== undefined && { helpText: field.description })}
        {...(error !== undefined && { customError: error })}
        value={typeof draft === 'string' ? draft : ''}
        onChange={({ value }) => {
          onEdit(value);
        }}
      >
        {choices.map(({ value, label }) => (
          <KiOption key={value} value={value}>
            {label}
          </KiOption>
        ))}
      </KiSelect>
    );
  }

  return (
    <View style={{ gap: tokens['ki-layout-spacing-xs'] }}>
      <Text
        accessible={false}
        importantForAccessibility="no"
        style={{ ...typography['body-1'], color: ink }}
      >
        {label}
      </Text>
      {field.type === 'boolean' ? (
        <Switch
          accessibilityLabel={label}
          value={draft === true}
          onValueChange={onEdit}
          trackColor={{
            true: tokens['ki-surface-primary-high-em'],
            false: tokens['ki-outline-control'],
          }}
          thumbColor={tokens['ki-surface-raised']}
          style={{
            minHeight: tokens['ki-control-size-touch'],
            minWidth: tokens['ki-control-size-touch'],
            alignSelf: 'flex-start',
          }}
        />
      ) : (
        <TextInput
          ref={target}
          accessibilityLabel={fieldName(label, required ? requiredLabel : undefined)}
          accessibilityHint={error ?? field.description}
          keyboardType={
            numeric
              ? 'numeric'
              : field.format === 'email'
                ? 'email-address'
                : field.format === 'uri'
                  ? 'url'
                  : 'default'
          }
          value={draft === undefined ? '' : String(draft)}
          placeholder={field.examples?.[0]}
          maxLength={field.maxLength}
          onChangeText={onEdit}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          onSubmitEditing={submitOnEnter ? submit : undefined}
          multiline={field.type === 'string' && !field.format && (field.maxLength ?? 0) > 120}
          style={{
            ...typography['body-1'],
            backgroundColor: tokens['ki-surface-s0'],
            borderRadius: tokens['ki-control-radius-item'],
            borderWidth: tokens['ki-control-border-width'],
            borderColor: tokens[error ? 'ki-text-danger-high-em' : 'ki-outline-control'],
            paddingStart: tokens['ki-layout-spacing-sm'],
            paddingEnd: tokens['ki-layout-spacing-sm'],
            minHeight: tokens['ki-control-size-touch'],
            color: ink,
            outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
            outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
            outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
          }}
        />
      )}
      <FieldMessage error={error} help={field.description} />
    </View>
  );
}
