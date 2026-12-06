import { schemaChoices } from '#kimen-shared/ki-form-schema';
import type { KiFormField, Scalar } from '#kimen-shared/ki-form-schema';
import { createDecimalCodec } from '#kimen-shared/number-input-numeric';
import { useRef, useState } from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { Switch, Text, TextInput, View } from 'react-native';

import { FieldMessage, fieldName } from './field-ui.js';
import { useRegisteredField } from './form-controller.js';
import { resolveKiSelectProps } from './generated/ki-select.js';
import { SelectControl } from './select-control.js';
import { useComponentTheme } from './theme-context.js';

interface SchemaFieldProps {
  readonly name: string;
  readonly field: KiFormField;
  readonly required: boolean;
  readonly draft: Scalar | undefined;
  readonly requiredLabel: string;
  readonly chooseLabel: string;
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
  submitOnEnter,
  onEdit,
}: SchemaFieldProps): ReactElement {
  const { tokens, typography } = useComponentTheme();
  const target = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const label = field.title ?? name;
  const choices = schemaChoices(field);
  const numeric = field.type === 'number' || field.type === 'integer';
  const { error, submitOnEditing, onLayout } = useRegisteredField(name, { name, target });
  const ink = tokens['ki-text-high-em'];

  if (choices) {
    return (
      <SelectControl
        schemaOwned
        options={resolveKiSelectProps({
          label,
          name,
          openerRef: target,
          required,
          placeholder: chooseLabel,
          helpText: field.description,
          customError: error,
          value: typeof draft === 'string' ? draft : '',
          onChange: ({ value }) => {
            onEdit(value);
          },
        })}
        roster={choices.map(({ value, label }) => ({
          identity: value,
          label: label.trim(),
          accessibleLabel: label.trim() || undefined,
          content: label,
          value,
          disabled: false,
        }))}
      />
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
          onLayout={onLayout}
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
          value={
            numeric && typeof draft === 'number'
              ? createDecimalCodec().edit(draft)
              : String(draft ?? '')
          }
          placeholder={field.examples?.[0]}
          maxLength={field.maxLength}
          onChangeText={onEdit}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          onSubmitEditing={
            submitOnEnter && submitOnEditing
              ? () => {
                  void submitOnEditing();
                }
              : undefined
          }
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
            minWidth: tokens['ki-control-size-touch'],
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
