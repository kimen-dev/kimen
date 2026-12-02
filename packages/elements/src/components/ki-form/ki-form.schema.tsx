import { h } from '@stencil/core';
import { formControls } from './ki-form.owner';

import {
  type KiFormContent,
  type KiFormField,
  type KiFormSchema,
  type Scalar,
  type SchemaErrorLabels,
  readSchemaContent,
  schemaChoices,
  schemaFieldError,
} from './ki-form.schema-data.js';

export type {
  KiFormContent,
  KiFormField,
  KiFormSchema,
  SchemaErrorLabels,
} from './ki-form.schema-data.js';

export function renderSchemaField(
  name: string,
  field: KiFormField,
  required: boolean,
  initial: Scalar | undefined,
  chooseLabel: string,
) {
  const common = { name, label: field.title ?? name, helpText: field.description ?? '', required };
  const value = typeof initial === 'string' ? initial : '';
  const choices = schemaChoices(field);
  if (choices) {
    return choices.length <= 3 ? (
      <ki-radio-group key={name} {...common} value={value}>
        {choices.map(({ value, label }) => (
          <ki-radio key={value} value={value}>
            {label}
          </ki-radio>
        ))}
      </ki-radio-group>
    ) : (
      <ki-select key={name} {...common} value={value} placeholder={chooseLabel}>
        {choices.map(({ value, label }) => (
          <ki-option key={value} value={value}>
            {label}
          </ki-option>
        ))}
      </ki-select>
    );
  }
  const length = {
    ...(field.minLength !== undefined ? { minlength: field.minLength } : {}),
    ...(field.maxLength !== undefined ? { maxlength: field.maxLength } : {}),
  };
  switch (field.type) {
    case 'boolean':
      return (
        <ki-switch key={name} name={name} helpText={common.helpText} checked={initial === true}>
          {common.label}
        </ki-switch>
      );
    case 'integer':
    case 'number':
      return (
        <ki-number-input
          key={name}
          {...common}
          value={typeof initial === 'number' ? initial : undefined}
          {...(field.minimum !== undefined ? { min: field.minimum } : {})}
          {...(field.maximum !== undefined ? { max: field.maximum } : {})}
          steppers={field.type === 'integer'}
        />
      );
    case 'string':
      if (field.format === 'date') return <ki-date-picker key={name} {...common} value={value} />;
      if (!field.format && (field.maxLength ?? 0) > 120) {
        return <ki-textarea key={name} {...common} value={value} rows={3} {...length} />;
      }
      return (
        <ki-input
          key={name}
          {...common}
          value={value}
          type={field.format === 'uri' ? 'url' : (field.format ?? 'text')}
          {...length}
          placeholder={field.examples?.[0] ?? ''}
        />
      );
  }
}

export function schemaContent(schema: KiFormSchema, data: FormData): KiFormContent {
  return readSchemaContent(schema, (name) => {
    const value = data.get(name);
    return typeof value === 'string' || value === null
      ? value
      : schema.properties[name]?.type === 'boolean'
        ? true
        : undefined;
  });
}

/** Check constraints native controls cannot enforce on untouched prefills. */
export function checkSchemaFields(
  form: HTMLFormElement,
  schema: KiFormSchema | undefined,
  labels: SchemaErrorLabels,
): void {
  if (!schema) return;
  const controls = formControls(form);
  const data = new FormData(form);
  for (const [name, definition] of Object.entries(schema.properties)) {
    const field = HTMLFormControlsCollection.prototype.namedItem.call(controls, name);
    if (!(field instanceof HTMLElement) || !('customError' in field)) continue;
    const value = data.get(name);
    const error = schemaFieldError(definition, value, labels);
    // A user edit can withdraw the displayed error without clearing the
    // property. Re-applying the same error must re-arm validity.
    if (error && field.customError === error) field.customError = '';
    field.customError = error;
  }
}
