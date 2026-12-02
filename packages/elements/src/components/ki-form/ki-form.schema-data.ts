export type Scalar = string | number | boolean;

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

export function schemaChoices(field: KiFormField): { label: string; value: string }[] | undefined {
  return (
    field.oneOf?.map(({ const: value, title }) => ({ value, label: title ?? value })) ??
    field.enum?.map((value, index) => ({ value, label: field.enumNames?.[index] ?? value }))
  );
}

export function readSchemaContent(
  schema: KiFormSchema,
  read: (name: string) => unknown,
): KiFormContent {
  const entries = new Map<string, Scalar>();
  for (const [name, field] of Object.entries(schema.properties)) {
    const value = read(name);
    if (field.type === 'boolean')
      entries.set(name, value !== null && value !== undefined && value !== false);
    else if (typeof value === 'string' && value !== '') {
      if (field.type === 'number' || field.type === 'integer') {
        const number = Number(value);
        if (Number.isFinite(number)) entries.set(name, number);
      } else {
        entries.set(name, value);
      }
    } else if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      (field.type === 'number' || field.type === 'integer')
    ) {
      entries.set(name, value);
    }
  }
  return Object.fromEntries(entries);
}

export interface SchemaErrorLabels {
  readonly integerLabel: string;
  readonly minLengthLabel: string;
  readonly maxLengthLabel: string;
}

export function schemaFieldError(
  definition: KiFormField,
  value: unknown,
  labels: SchemaErrorLabels,
): string {
  if (
    definition.type === 'integer' &&
    ((typeof value === 'string' && value !== '') || typeof value === 'number') &&
    !Number.isInteger(Number(value))
  )
    return labels.integerLabel;
  if (definition.type === 'string' && typeof value === 'string' && value !== '') {
    if (definition.minLength !== undefined && value.length < definition.minLength) {
      return labels.minLengthLabel.replace('{limit}', String(definition.minLength));
    }
    if (definition.maxLength !== undefined && value.length > definition.maxLength) {
      return labels.maxLengthLabel.replace('{limit}', String(definition.maxLength));
    }
  }
  return '';
}
