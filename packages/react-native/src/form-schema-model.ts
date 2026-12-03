import { isoDate } from '#kimen-shared/ki-date-picker-dates';
import { isSchemaEmail, normalizeSchemaEmail } from '#kimen-shared/ki-form-email';
import { readSchemaContent, schemaChoices, schemaFieldError } from '#kimen-shared/ki-form-schema';
import type { KiFormField, SchemaErrorLabels } from '#kimen-shared/ki-form-schema';
import { createDecimalCodec } from '#kimen-shared/number-input-numeric';

import type { KiFormContent, KiFormSchema } from './generated/ki-form.js';
import type { KiNativeFormField } from './form-controller.js';

interface ModelLabels extends SchemaErrorLabels {
  readonly requiredFieldLabel: string;
}

function validFormat(format: KiFormField['format'], value: string): boolean {
  if (format === 'date') return isoDate(value) !== undefined;
  if (format === 'email') return isSchemaEmail(value);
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
  let parse: ReturnType<typeof createDecimalCodec>['parse'] | undefined;
  const submitted = readSchemaContent(schema, (name) => {
    const field = schema.properties[name];
    if (!field) return undefined;
    const draft = schemaDraft(values, name, field);
    if (field.type === 'boolean') return draft === true;
    if (typeof draft !== 'string') return draft;
    if (field.type === 'number' || field.type === 'integer') {
      return (parse ??= createDecimalCodec().parse)(draft);
    }
    if (field.format === 'email') return normalizeSchemaEmail(draft);
    return field.format === 'uri' ? draft.replaceAll(/[\r\n]/gu, '').trim() : draft;
  });
  return Object.entries(schema.properties).map(([name, field]) => {
    const draft = schemaDraft(values, name, field);
    const value = Object.hasOwn(submitted, name) ? submitted[name] : undefined;
    const choices = schemaChoices(field);
    const numeric = field.type === 'number' || field.type === 'integer';
    const missing =
      draft === undefined ||
      draft === '' ||
      (numeric && typeof draft === 'string' && !draft.trim());
    const invalid =
      (schema.required?.includes(name) === true &&
        field.type !== 'boolean' &&
        value === undefined) ||
      (!missing &&
        ((choices !== undefined && !choices.some((choice) => choice.value === value)) ||
          (field.type === 'string' &&
            (typeof draft !== 'string' ||
              (typeof value === 'string' && !validFormat(field.format, value)))) ||
          (numeric &&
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
