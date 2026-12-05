export type ActionScalar = boolean | number | string;

/** A scalar action value or a bounded array of them. */
export type ActionScalarValue = ActionScalar | readonly ActionScalar[];

/** A guarded action can carry scalars, arrays of scalars, and one level of named fields. */
export type ActionData = Readonly<
  Record<string, ActionScalarValue | Readonly<Record<string, ActionScalarValue>> | null>
>;

/** Projection rules for one scalar field or an array of the same kind. */
export interface ScalarDetailField {
  readonly type:
    | 'boolean'
    | 'number'
    | 'string'
    | 'scalar'
    | 'positive-integer'
    | 'nonnegative-integer';
  /** When set, the event may omit the field. */
  readonly optional?: boolean;
  /** Required for string and scalar fields, in UTF-16 code units. */
  readonly maxLength?: number;
  /** When set, the field is an array of the declared scalar type. */
  readonly maxItems?: number;
  /** Allowed values for a string field, when its domain is closed. */
  readonly values?: readonly string[];
}

export type ActionDetailField =
  | ScalarDetailField
  | { readonly type: 'filter-state'; readonly optional?: boolean }
  | {
      readonly type: 'object';
      readonly optional?: boolean;
      readonly nullable?: boolean;
      readonly fields: Readonly<Record<string, ScalarDetailField>>;
    };

export type ActionDetails = Readonly<Record<string, Readonly<Record<string, ActionDetailField>>>>;

const cappedInteger = (value: unknown, maximum: number): boolean =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= maximum;

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function validField(field: unknown, allowObject: boolean): boolean {
  if (!record(field) || (field['optional'] !== undefined && typeof field['optional'] !== 'boolean'))
    return false;
  const { type, maxLength, maxItems, values } = field;
  if (type === 'filter-state') {
    return allowObject && Object.keys(field).every((key) => key === 'type' || key === 'optional');
  }
  if (type === 'object') {
    return (
      allowObject &&
      Object.keys(field).every((key) => ['type', 'optional', 'nullable', 'fields'].includes(key)) &&
      (field['nullable'] === undefined || typeof field['nullable'] === 'boolean') &&
      validFields(field['fields'], false)
    );
  }
  const text = type === 'string' || type === 'scalar';
  return (
    Object.keys(field).every((key) =>
      ['type', 'maxLength', 'maxItems', 'optional', 'values'].includes(key),
    ) &&
    (text
      ? cappedInteger(maxLength, 1_024)
      : (type === 'boolean' ||
          type === 'number' ||
          type === 'positive-integer' ||
          type === 'nonnegative-integer') &&
        maxLength === undefined) &&
    (maxItems === undefined || cappedInteger(maxItems, 100)) &&
    (values === undefined ||
      (type === 'string' &&
        typeof maxLength === 'number' &&
        Array.isArray(values) &&
        cappedInteger(values.length, 16) &&
        values.every((item: unknown) => typeof item === 'string' && item.length <= maxLength)))
  );
}

function validFields(fields: unknown, allowObject: boolean): boolean {
  return (
    record(fields) &&
    Object.keys(fields).length <= 16 &&
    Object.entries(fields).every(
      ([name, field]) =>
        /^[A-Za-z][A-Za-z0-9_]{0,63}$/u.test(name) &&
        name !== 'constructor' &&
        name !== 'prototype' &&
        name !== 'toJSON' &&
        validField(field, allowObject),
    )
  );
}

/** Shared by catalog registration and generation. */
export function validActionDetails(
  details: unknown,
  events: Readonly<Record<string, unknown>>,
): boolean {
  return (
    record(details) &&
    Object.entries(details).every(
      ([event, fields]) => Object.hasOwn(events, event) && validFields(fields, true),
    )
  );
}

function ownValue(object: unknown, key: string | number): unknown {
  return typeof object === 'object' && object !== null
    ? Object.getOwnPropertyDescriptor(object, key)?.value
    : undefined;
}

function matches(value: unknown, field: ScalarDetailField): value is ActionScalar {
  if (field.type === 'positive-integer' || field.type === 'nonnegative-integer') {
    const minimum = field.type === 'positive-integer' ? 1 : 0;
    return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum;
  }
  if (field.type !== 'scalar' && typeof value !== field.type) return false;
  if (typeof value === 'string')
    return value.length <= (field.maxLength ?? 0) && (field.values?.includes(value) ?? true);
  return typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value));
}

function readScalar(value: unknown, field: ScalarDetailField): ActionScalarValue | undefined {
  if (field.maxItems === undefined) return matches(value, field) ? value : undefined;
  if (!Array.isArray(value) || value.length > Math.min(field.maxItems, 100)) return undefined;
  const items: ActionScalar[] = [];
  for (let index = 0; index < value.length; index++) {
    const item = ownValue(value, index);
    if (!matches(item, field)) return undefined;
    items.push(item);
  }
  return Object.freeze(items);
}

function readFields<F extends ActionDetailField, V>(
  detail: unknown,
  fields: Readonly<Record<string, F>>,
  read: (value: unknown, field: F) => V | undefined,
): Readonly<Record<string, V>> | undefined {
  const data = Object.create(null) as Record<string, V>;
  for (const [name, field] of Object.entries(fields)) {
    const descriptor =
      typeof detail === 'object' && detail !== null
        ? Object.getOwnPropertyDescriptor(detail, name)
        : undefined;
    if (descriptor === undefined && field.optional === true) continue;
    const value = read(descriptor?.value, field);
    if (value === undefined) return undefined;
    data[name] = value;
  }
  return Object.freeze(data);
}

function readValue(value: unknown, field: ActionDetailField): ActionData[string] | undefined {
  if (field.type === 'filter-state') return serializeFilterState(value);
  if (field.type !== 'object') return readScalar(value, field);
  if (value === null && field.nullable === true) return null;
  return record(value) ? readFields(value, field.fields, readScalar) : undefined;
}

/** Leave room under the 8 KiB MCP relay ceiling for the envelope and action name. */
const DETAIL_BYTES = 7_168;

function relayBytes(json: string): number {
  // Upper-bound escaping by counting each non-ASCII UTF-16 code unit as six bytes.
  return json.replace(/[^\x20-\x7e]|\\[bfnrt]/g, '......').length;
}

const FILTER_STATE_FIELD = { type: 'string', maxLength: 1_024 } as const;
const FILTER_STATE_LIST = { ...FILTER_STATE_FIELD, maxItems: 100 } as const;

/** Keep the declared JSON string channel for filter actions and collected values. */
export function serializeFilterState(value: unknown): string | undefined {
  if (!record(value)) return undefined;
  const keys = Object.keys(value);
  if (keys.length > 16) return undefined;

  const state = Object.create(null) as Record<string, ActionScalarValue>;
  for (const key of keys) {
    if (!key.trim() || key.length > 64) return undefined;
    const input = ownValue(value, key);
    const field = readScalar(input, Array.isArray(input) ? FILTER_STATE_LIST : FILTER_STATE_FIELD);
    if (field === undefined) return undefined;
    state[key] = field;
  }
  if (typeof state['search'] !== 'string' || typeof state['timeRange'] !== 'string') {
    return undefined;
  }

  const serialized = JSON.stringify(state);
  return relayBytes(JSON.stringify(serialized)) <= DETAIL_BYTES ? serialized : undefined;
}

export function projectActionDetail(
  details: ActionDetails,
  event: { readonly type: string; readonly detail?: unknown },
): ActionData | null {
  const fields = Object.hasOwn(details, event.type) ? details[event.type] : undefined;
  const detail: unknown = 'detail' in event ? event.detail : undefined;
  const data = readFields(detail, fields ?? {}, readValue);
  if (data === undefined) return null;
  return relayBytes(JSON.stringify(data)) <= DETAIL_BYTES ? data : null;
}
