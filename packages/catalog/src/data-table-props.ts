type Rule = (value: unknown) => boolean;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const string: Rule = (value) => typeof value === 'string';
const label: Rule = (value) => typeof value === 'string' && value.trim().length > 0;
const key: Rule = (value) =>
  label(value) && value !== '__proto__' && value !== 'constructor' && value !== 'prototype';
const number: Rule = (value) => typeof value === 'number' && Number.isFinite(value);
const boolean: Rule = (value) => typeof value === 'boolean';
const digits: Rule = (value) =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100;

const optional =
  (rule: Rule): Rule =>
  (value) =>
    value === undefined || rule(value);
const oneOf =
  (...choices: string[]): Rule =>
  (value) =>
    typeof value === 'string' && choices.includes(value);
const list =
  (item: Rule): Rule =>
  (value) =>
    Array.isArray(value) && value.every(item);
const distinct = (values: unknown[]): boolean => new Set(values).size === values.length;

function shape(fields: Readonly<Record<string, Rule>>): Rule {
  return (value) =>
    isObject(value) &&
    Object.keys(value).every((name) => Object.hasOwn(fields, name)) &&
    Object.entries(fields).every(([name, rule]) => rule(value[name]));
}

const dateStyle = optional(oneOf('full', 'long', 'medium', 'short'));
const format = shape({
  style: optional(oneOf('decimal', 'percent', 'currency', 'unit')),
  notation: optional(oneOf('standard', 'compact')),
  currency: optional(string),
  unit: optional(string),
  minimumFractionDigits: optional(digits),
  maximumFractionDigits: optional(digits),
  dateStyle,
  timeStyle: dateStyle,
  timeZone: optional(string),
});

const column = shape({
  key,
  label,
  type: optional(oneOf('text', 'number', 'date', 'status', 'person', 'trend')),
  sortable: optional(boolean),
  numeric: optional(boolean),
  meta: optional(boolean),
  format: optional(format),
  unit: optional(string),
});

const numbers = list(number);
const cell: Rule = (value) =>
  value === null || string(value) || number(value) || boolean(value) || numbers(value);
const actions: Rule = (value) => Array.isArray(value) && value.every(label) && distinct(value);

function records(id: string, entry: (value: Record<string, unknown>) => boolean): Rule {
  return (value) => {
    if (!Array.isArray(value)) return false;
    const ids = new Set<unknown>();
    for (const record of value as unknown[]) {
      if (!isObject(record) || !key(record[id]) || ids.has(record[id]) || !entry(record)) {
        return false;
      }
      ids.add(record[id]);
    }
    return true;
  };
}

const columns = records('key', column);
const tone = oneOf('neutral', 'info', 'success', 'warning', 'danger');
const rules = new Map<string, Rule>([
  ['columns', (value) => Array.isArray(value) && value.length > 0 && columns(value)],
  [
    'rows',
    records('id', (row) => Object.entries(row).every(([name, value]) => key(name) && cell(value))),
  ],
  ['filter', shape({ key, label, options: actions })],
  [
    'tones',
    (value) =>
      isObject(value) && Object.entries(value).every(([name, item]) => key(name) && tone(item)),
  ],
  ['row-actions', actions],
  ['bulk-actions', actions],
]);

/** Validate the grid's structured attribute text before a guarded renderer assigns it. */
export function validDataTableProp(name: string, value: string): boolean {
  const rule = rules.get(name);
  if (!rule) return true;
  try {
    return rule(JSON.parse(value));
  } catch {
    return false;
  }
}
