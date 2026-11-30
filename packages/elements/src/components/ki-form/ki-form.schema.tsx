import { h } from '@stencil/core';

type Scalar = string | number | boolean;

export interface KiFormField {
  readonly type: 'string' | 'number' | 'integer' | 'boolean';
  readonly title?: string;
  readonly description?: string;
  readonly format?: 'email' | 'uri' | 'date';
  readonly enum?: readonly string[];
  readonly enumNames?: readonly string[];
  readonly oneOf?: readonly { const: string; title?: string }[];
  readonly default?: Scalar;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly examples?: readonly string[];
}

export interface KiFormSchema {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, KiFormField>>;
  readonly required?: readonly string[];
}

export type KiFormContent = Record<string, Scalar>;

export function renderSchemaField(
  name: string,
  field: KiFormField,
  required: boolean,
  initial: Scalar | undefined,
  chooseLabel: string,
) {
  const common = { name, label: field.title ?? name, helpText: field.description ?? '', required };
  const value = typeof initial === 'string' ? initial : '';
  const choices =
    field.oneOf?.map(({ const: value, title }) => ({ value, label: title ?? value })) ??
    field.enum?.map((value, index) => ({ value, label: field.enumNames?.[index] ?? value }));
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
  const entries = new Map<string, Scalar>();
  for (const [name, field] of Object.entries(schema.properties)) {
    const value = data.get(name);
    if (field.type === 'boolean') entries.set(name, value !== null);
    else if (typeof value === 'string' && value !== '') {
      if (field.type === 'number' || field.type === 'integer') {
        const number = Number(value);
        if (Number.isFinite(number)) entries.set(name, number);
      } else {
        entries.set(name, value);
      }
    }
  }
  return Object.fromEntries(entries);
}

/** Schema integers must satisfy a constraint beyond the number field's range. */
export function checkSchemaIntegers(
  form: HTMLFormElement,
  schema: KiFormSchema | undefined,
  integerLabel: string,
): void {
  if (!schema) return;
  for (const [name, definition] of Object.entries(schema.properties)) {
    if (definition.type !== 'integer') continue;
    const field = form.elements.namedItem(name);
    if (!(field instanceof HTMLElement) || field.localName !== 'ki-number-input') continue;
    const number = field as HTMLKiNumberInputElement;
    number.customError = '';
    if (number.value !== undefined && !Number.isInteger(number.value)) {
      number.customError = integerLabel;
    }
  }
}
