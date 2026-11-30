export type ActionScalar = boolean | number | string;

/** A guarded action can carry scalars and bounded arrays of scalars. */
export type ActionData = Readonly<Record<string, ActionScalar | readonly ActionScalar[]>>;

export interface ActionDetailField {
  readonly type: 'boolean' | 'number' | 'string' | 'scalar';
  /** When set, the event may omit the field. */
  readonly optional?: boolean;
  /** Required for string and scalar fields, in UTF-16 code units. */
  readonly maxLength?: number;
  /** When set, the field is an array of the declared scalar type. */
  readonly maxItems?: number;
}

export type ActionDetails = Readonly<Record<string, Readonly<Record<string, ActionDetailField>>>>;

const cappedInteger = (value: unknown, maximum: number): boolean =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= maximum;

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Shared by catalog registration and generation. */
export function validActionDetails(
  details: unknown,
  events: Readonly<Record<string, unknown>>,
): boolean {
  return (
    record(details) &&
    Object.entries(details).every(
      ([event, fields]) =>
        Object.hasOwn(events, event) &&
        record(fields) &&
        Object.keys(fields).length <= 16 &&
        Object.entries(fields).every(
          ([name, field]) =>
            /^[A-Za-z][A-Za-z0-9_]{0,63}$/u.test(name) &&
            name !== 'constructor' &&
            name !== 'prototype' &&
            name !== 'toJSON' &&
            record(field) &&
            Object.keys(field).every((key) =>
              ['type', 'maxLength', 'maxItems', 'optional'].includes(key),
            ) &&
            (field['optional'] === undefined || typeof field['optional'] === 'boolean') &&
            (field['type'] === 'string' || field['type'] === 'scalar'
              ? cappedInteger(field['maxLength'], 1_024)
              : (field['type'] === 'boolean' || field['type'] === 'number') &&
                field['maxLength'] === undefined) &&
            (field['maxItems'] === undefined || cappedInteger(field['maxItems'], 100)),
        ),
    )
  );
}

function ownValue(object: unknown, key: string | number): unknown {
  return typeof object === 'object' && object !== null
    ? Object.getOwnPropertyDescriptor(object, key)?.value
    : undefined;
}

function matches(value: unknown, field: ActionDetailField): value is ActionScalar {
  if (field.type !== 'scalar' && typeof value !== field.type) return false;
  if (typeof value === 'string') return value.length <= (field.maxLength ?? 0);
  return typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value));
}

function readValue(value: unknown, field: ActionDetailField): ActionData[string] | undefined {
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

/** Leave room under the 8 KiB MCP relay ceiling for the envelope and action name. */
const DETAIL_BYTES = 7_168;

export function projectActionDetail(details: ActionDetails, event: Event): ActionData | null {
  const fields = Object.hasOwn(details, event.type) ? details[event.type] : undefined;
  const detail: unknown = 'detail' in event ? event.detail : undefined;
  const data: Record<string, ActionData[string]> = Object.create(null) as Record<
    string,
    ActionData[string]
  >;
  for (const [name, field] of Object.entries(fields ?? {})) {
    const descriptor =
      typeof detail === 'object' && detail !== null
        ? Object.getOwnPropertyDescriptor(detail, name)
        : undefined;
    if (descriptor === undefined && field.optional === true) continue;
    const value = readValue(descriptor?.value, field);
    if (value === undefined) return null;
    data[name] = value;
  }
  // Upper-bound the relay's escaping by counting each non-ASCII UTF-16 code
  // unit as six bytes. JSON already escapes most controls and lone surrogates.
  const json = JSON.stringify(data);
  const bytes = json.replace(/[^\x20-\x7e]|\\[bfnrt]/g, '......').length;
  return bytes <= DETAIL_BYTES ? Object.freeze(data) : null;
}
