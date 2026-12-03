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
  const entries: [string, Scalar][] = [];
  for (const [name, field] of Object.entries(schema.properties)) {
    const value = read(name);
    if (field.type === 'boolean') {
      entries.push([name, value !== null && value !== undefined && value !== false]);
    } else if (value !== '' && (typeof value === 'string' || typeof value === 'number')) {
      if (field.type === 'number' || field.type === 'integer') {
        const number = Number(value);
        if (Number.isFinite(number)) entries.push([name, number]);
      } else if (typeof value === 'string') {
        entries.push([name, value]);
      }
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
  if ((typeof value !== 'string' && typeof value !== 'number') || value === '') return '';
  if (definition.type === 'integer' && !Number.isInteger(Number(value))) {
    return labels.integerLabel;
  }
  if (definition.type === 'string' && typeof value === 'string') {
    if (definition.minLength !== undefined && value.length < definition.minLength) {
      return labels.minLengthLabel.replace('{limit}', String(definition.minLength));
    }
    if (definition.maxLength !== undefined && value.length > definition.maxLength) {
      return labels.maxLengthLabel.replace('{limit}', String(definition.maxLength));
    }
  }
  return '';
}
