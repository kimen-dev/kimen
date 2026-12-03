import { isoDate } from '#kimen-shared/ki-date-picker-dates';
import { readSchemaContent, schemaChoices, schemaFieldError } from '#kimen-shared/ki-form-schema';
import type { KiFormField, SchemaErrorLabels } from '#kimen-shared/ki-form-schema';

import type { KiFormContent, KiFormSchema } from './generated/ki-form.js';
import type { KiNativeFormField } from './form-controller.js';

interface ModelLabels extends SchemaErrorLabels {
  readonly requiredFieldLabel: string;
}

// Match the single-address constraint for HTML's email input.
const email =
  /^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*$/iu;

function validFormat(format: KiFormField['format'], value: string): boolean {
  if (format === 'date') return isoDate(value) !== undefined;
  if (format === 'email') return email.test(value);
  if (format !== 'uri') return true;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function schemaDraft(
  values: KiFormContent,
  name: string,
  field: KiFormField,
): KiFormContent[string] | undefined {
  return Object.hasOwn(values, name) ? values[name] : field.default;
}

/** Validate and serialize the schema model even while its editors suspend. */
export function schemaFields(
  schema: KiFormSchema,
  values: KiFormContent,
  labels: ModelLabels,
  target: (name: string) => KiNativeFormField['target'],
): KiNativeFormField[] {
  const submitted = readSchemaContent(schema, (name) => {
    const field = schema.properties[name];
    if (!field) return undefined;
    const draft = schemaDraft(values, name, field);
    if (field.type === 'boolean') return draft === true;
    if (typeof draft === 'string' && (field.format === 'email' || field.format === 'uri')) {
      return draft.replaceAll(/[\r\n]/gu, '').trim();
    }
    return draft;
  });
  return Object.entries(schema.properties).map(([name, field]) => {
    const draft = schemaDraft(values, name, field);
    const value = Object.hasOwn(submitted, name) ? submitted[name] : undefined;
    const choices = schemaChoices(field);
    const missing = draft === undefined || draft === '';
    const invalid =
      (schema.required?.includes(name) === true &&
        field.type !== 'boolean' &&
        value === undefined) ||
      (!missing &&
        ((choices !== undefined && !choices.some((choice) => choice.value === value)) ||
          (field.type === 'string' &&
            (typeof draft !== 'string' ||
              (typeof value === 'string' && !validFormat(field.format, value)))) ||
          ((field.type === 'number' || field.type === 'integer') &&
            (typeof value !== 'number' ||
              (field.minimum !== undefined && value < field.minimum) ||
              (field.maximum !== undefined && value > field.maximum)))));
    const message = invalid ? labels.requiredFieldLabel : schemaFieldError(field, value, labels);
    return {
      name,
      label: field.title ?? name,
      target: target(name),
      value: message ? undefined : value,
      validate: () => message,
    };
  });
}
