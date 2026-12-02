// GENERATED from packages/animation/src/contracts/scene-validation.ts.
import {
  fieldValue,
  measurementFirst,
  measurementLast,
  type SceneDescriptor,
  type SceneField,
  type SceneFields,
  codeTextFormats,
  quantityPatterns,
  sceneSchedule,
  type SceneSpec,
  type SceneRule,
  statedAmount,
  statedPercent,
  statedRate,
  sceneTextPattern,
} from './scene-definition.js';

export interface SceneIssue {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}

export type SceneValidation<Data> =
  | { readonly ok: true; readonly value: SceneSpec<Data>; readonly issues: readonly [] }
  | { readonly ok: false; readonly issues: readonly SceneIssue[] };

const bytes = 65_536;
const maxDepth = 16;
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
const encoder = new TextEncoder();
const childPath = (path: string, key: string) => (path ? `${path}.${key}` : key);

const issue = (code: string, path: string, message: string): SceneIssue => ({
  code,
  path,
  message,
});
const oversized = issue('size', '', 'spec is larger than 65536 UTF-8 bytes');

export function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

function safeInput(value: unknown): SceneIssue | undefined {
  const seen = new Set<object>();
  let nodes = 0;
  let textBudget = 0;
  function verify(current: unknown, path: string, depth: number): SceneIssue | undefined {
    nodes += 1;
    if (nodes > bytes || depth > maxDepth)
      return issue('unsafe-data', path, 'exceeds the scene structure limit');
    if (typeof current === 'string') {
      textBudget += encoder.encode(current).length;
      return textBudget > bytes ? oversized : undefined;
    }
    if (current === null || typeof current === 'boolean' || typeof current === 'number')
      return undefined;
    if (!(Array.isArray(current) || isRecord(current)) || seen.has(current)) {
      return issue('unsafe-data', path, 'must be plain JSON data');
    }
    seen.add(current);
    const array = Array.isArray(current);
    const keys = Reflect.ownKeys(current).filter((key) => !array || key !== 'length');
    if (array && keys.length !== current.length)
      return issue('unsafe-data', path, 'must be a dense list');
    for (const [index, key] of keys.entries()) {
      if (typeof key !== 'string' || (array && key !== String(index))) {
        return issue('unsafe-data', path, 'must contain plain JSON keys');
      }
      const next = array ? `${path}[${key}]` : childPath(path, key);
      const property = Object.getOwnPropertyDescriptor(current, key);
      if (forbidden.has(key) || !property?.enumerable || !Object.hasOwn(property, 'value')) {
        return issue('unsafe-data', next, 'must be an own JSON data property');
      }
      textBudget += encoder.encode(key).length;
      if (textBudget > bytes) return oversized;
      const invalid = verify(property.value, next, depth + 1);
      if (invalid) return invalid;
    }
    seen.delete(current);
    return undefined;
  }
  return verify(value, '', 0);
}

/** Convert the same structured issue to the public element and scene-tool text. */
export function sceneIssueText({ path, message }: SceneIssue): string {
  return path ? `${path} ${message}` : message;
}

function checkObject(
  fields: SceneFields,
  value: Record<string, unknown>,
  path: string,
  id: string,
  issues: SceneIssue[],
): void {
  const reject = (key: string) =>
    issues.push(issue('unknown-field', childPath(path, key), `is not a field of ${id}`));
  for (const key of Object.keys(value).sort()) {
    if (!Object.hasOwn(fields, key)) reject(key);
  }
  for (const [key, field] of Object.entries(fields)) {
    const next = childPath(path, key);
    if (Object.hasOwn(value, key)) checkField(field, value[key], next, id, issues);
    else if (field.required) issues.push(issue('required', next, 'is required'));
  }
}

function checkField(
  field: SceneField,
  value: unknown,
  path: string,
  id: string,
  issues: SceneIssue[],
): void {
  const add = (code: string, message: string) => issues.push(issue(code, path, message));
  if (field.kind === 'object') {
    if (isRecord(value)) checkObject(field.fields, value, path, id, issues);
    else add('type', 'must be an object');
    return;
  }
  if (field.kind === 'list') {
    if (!Array.isArray(value)) {
      add('type', 'must be a list');
      return;
    }
    if (value.length < field.min || value.length > field.max) {
      const expected =
        field.min === field.max
          ? String(field.min)
          : `${String(field.min)} to ${String(field.max)}`;
      add('list-length', `needs ${expected} items (got ${String(value.length)})`);
    }
    value.forEach((item, index) => {
      checkField(field.item, item, `${path}[${String(index)}]`, id, issues);
    });
    return;
  }
  if (field.kind === 'text') {
    if (typeof value !== 'string') {
      add('type', 'must be text');
      return;
    }
    const length = Array.from(value).length;
    if (field.min !== undefined && length < field.min && !(field.nonblank && length === 0))
      add('min-length', `must contain at least ${String(field.min)} characters`);
    if (field.max !== undefined && length > field.max)
      add('max-length', `is longer than ${String(field.max)} characters`);
    if (field.nonblank && !/\S/u.test(value)) add('blank', 'must not be blank');
    if (field.enum && !field.enum.includes(value))
      add('enum', `must be one of: ${field.enum.join(', ')}`);
    if (field.template && !value.includes(field.template))
      add('template', `must contain ${field.template}`);
    if (field.pattern && !sceneTextPattern(field.pattern.source)?.test(value))
      add(field.pattern.code, field.pattern.message);
    return;
  }
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    (field.kind === 'integer' && !Number.isInteger(value))
  ) {
    add('type', field.kind === 'integer' ? 'must be an integer' : 'must be a finite number');
    return;
  }
  if (field.min !== undefined && value < field.min)
    add('minimum', `must be at least ${String(field.min)}`);
  if (field.max !== undefined && value > field.max)
    add('maximum', `must be at most ${String(field.max)}`);
  if (field.enum && !field.enum.includes(value))
    add('enum', `must be one of: ${field.enum.join(', ')}`);
}

function checkPercentCrossing(
  rule: Extract<SceneRule, { kind: 'percent-crossing' }>,
  source: unknown,
  issues: SceneIssue[],
): void {
  if (!Array.isArray(source)) return;
  for (const [index, panel] of source.entries()) {
    if (!isRecord(panel)) continue;
    const label = panel['limit'];
    const value = panel['value'];
    const path = `data.${rule.source}[${String(index)}]`;
    const limit = typeof label === 'string' ? statedPercent(label) : undefined;
    if (typeof label === 'string' && limit === undefined)
      issues.push(
        issue('percent-limit', `${path}.limit`, 'must state one integer percentage from 1% to 99%'),
      );
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (value !== Math.round(value * 100) / 100)
      issues.push(
        issue('percent-precision', `${path}.value`, 'must have at most two decimal places'),
      );
    if (limit === undefined) continue;
    if (index === 0 && (value <= limit || value / 2 > limit))
      issues.push(issue(rule.code, `${path}.value`, rule.message));
    if (index === 1 && value >= limit)
      issues.push(issue('percent-recovery', `${path}.value`, 'must end below its limit'));
  }
}

function checkCommonUnit(
  entries: readonly { readonly unit: string | undefined; readonly path: string }[],
  code: string,
  message: string,
  issues: SceneIssue[],
): void {
  let expected: string | undefined;
  for (const { unit, path } of entries) {
    if (unit === undefined) continue;
    expected ??= unit;
    if (unit !== expected) issues.push(issue(code, path, message));
  }
}

function checkOrder(
  items: readonly unknown[],
  read: (item: unknown, index: number) => number | undefined,
  inOrder: (previous: number, current: number) => boolean,
  reject: (index: number) => void,
  gap: 'skip' | 'reset',
): void {
  let previous: number | undefined;
  items.forEach((item, index) => {
    const current = read(item, index);
    if (current !== undefined && previous !== undefined && !inOrder(previous, current)) {
      reject(index);
    }
    if (current !== undefined || gap === 'reset') previous = current;
  });
}

function checkStockBalance(
  rule: Extract<SceneRule, { kind: 'stock-balance' }>,
  data: unknown,
  issues: SceneIssue[],
): void {
  const [input, before, after] = [rule.source, rule.before, rule.path].map((path) => {
    const label = fieldValue(data, path);
    if (typeof label !== 'string') return undefined;
    const rate = statedRate(label);
    if (!rate)
      issues.push(
        issue('stock-rate', `data.${path}`, 'must state one nonnegative integer rate and its unit'),
      );
    return rate;
  });
  if (input) {
    checkCommonUnit(
      [
        { unit: input.unit, path: `data.${rule.source}` },
        { unit: before?.unit, path: `data.${rule.before}` },
        { unit: after?.unit, path: `data.${rule.path}` },
      ],
      'rate-unit',
      'must use the same unit as the inflow',
      issues,
    );
  }
  if (input && before && after && !(before.value < input.value && input.value < after.value))
    issues.push(issue(rule.code, `data.${rule.path}`, rule.message));
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

function checkConservedFlow(
  rule: Extract<SceneRule, { kind: 'conserved-flow' }>,
  data: unknown,
  issues: SceneIssue[],
): void {
  function amounts(path: string): readonly (number | undefined)[] | undefined {
    const labels = fieldValue(data, path);
    if (!Array.isArray(labels)) return undefined;
    return labels.map((label, index) => {
      if (typeof label !== 'string') return undefined;
      const amount = statedAmount(label);
      if (amount === undefined)
        issues.push(
          issue(
            'flow-amount',
            `data.${path}[${String(index)}]`,
            'must end with a space and a positive integer amount',
          ),
        );
      return amount;
    });
  }
  const sources = amounts(rule.source);
  const destinations = amounts(rule.destination);
  if (!sources || !destinations) return;
  if (
    sources.every((n) => n !== undefined) &&
    destinations.every((n) => n !== undefined) &&
    sum(sources) !== sum(destinations)
  )
    issues.push(
      issue('flow-total', `data.${rule.destination}`, 'must total the same amount as the sources'),
    );
  const matrix = fieldValue(data, rule.path);
  if (matrix === undefined) {
    const matches = (actual: readonly (number | undefined)[], sample: readonly number[]) =>
      actual.length === sample.length && actual.every((value, i) => value === sample[i]);
    if (
      !rule.example ||
      !matches(sources, rule.example.sources) ||
      !matches(destinations, rule.example.destinations)
    )
      issues.push(issue(rule.code, `data.${rule.path}`, rule.message));
    return;
  }
  if (!Array.isArray(matrix)) return;
  if (matrix.length !== sources.length)
    issues.push(issue('flow-rows', `data.${rule.path}`, 'must have one row per source'));
  const rows = matrix.map((row, i) => {
    if (!Array.isArray(row)) return undefined;
    const path = `data.${rule.path}[${String(i)}]`;
    if (row.length !== destinations.length)
      issues.push(issue('flow-columns', path, 'must have one amount per destination'));
    if (!row.every((value): value is number => Number.isSafeInteger(value) && value >= 0))
      return undefined;
    const source = sources[i];
    if (source !== undefined && sum(row) !== source)
      issues.push(issue('flow-row-total', path, 'must total the source amount'));
    return row.length === destinations.length ? row : undefined;
  });
  if (rows.length === sources.length && rows.every((row) => row !== undefined)) {
    destinations.forEach((amount, j) => {
      if (amount !== undefined && sum(rows.map((row) => row[j] ?? 0)) !== amount)
        issues.push(
          issue(
            'flow-column-total',
            `data.${rule.destination}[${String(j)}]`,
            'must match the total of the incoming bands',
          ),
        );
    });
  }
}

// Scene text is capped at 60 characters. An integer with 60 decimal places
// compares any two validated values exactly, including mixed-scale decimals.
const precision = 60;
const unit = 10n ** BigInt(precision);

const decimal = new RegExp(quantityPatterns.decimal, 'u');
const signed = new RegExp(quantityPatterns.signed, 'u');
const positivePercentage = new RegExp(quantityPatterns.percentage, 'u');
const integerYear = new RegExp(quantityPatterns.year, 'u');

/** Parse a decimal into fixed-point units so small changes survive cancellation. */
export function decimalQuantity(text: string): bigint | undefined {
  if (text.length > precision || !decimal.test(text)) return undefined;
  const negative = text.startsWith('-') || text.startsWith('−');
  const unsigned = negative || text.startsWith('+') ? text.slice(1) : text;
  const [whole = '', fraction = ''] = unsigned.split('.');
  return (negative ? -1n : 1n) * BigInt(whole + fraction.padEnd(precision, '0'));
}

function checkQuantityList(
  rule: NonNullable<SceneDescriptor['quantityRules']>[number],
  items: readonly unknown[],
  issues: SceneIssue[],
): void {
  const path = `data.${rule.path}`;
  const entry = (index: number) =>
    `${path}[${String(index)}]${rule.field === undefined ? '' : `.${rule.field}`}`;
  const values = items.map((item) =>
    rule.field === undefined ? item : fieldValue(item, rule.field),
  );
  if (rule.kind === 'increasing-years') {
    checkOrder(
      values,
      (value, index) => {
        if (typeof value !== 'string') return undefined;
        const year = Number(value);
        if (!integerYear.test(value) || !Number.isSafeInteger(year)) {
          issues.push(issue('year', entry(index), 'must be an integer year written in digits'));
          return undefined;
        }
        return year;
      },
      (previous, current) => current > previous,
      (index) => issues.push(issue(rule.code, entry(index), rule.message)),
      'skip',
    );
    return;
  }
  const percentage = rule.kind === 'percentage-total';
  const end = values.length - 1;
  const amounts = values.map((value, index) => {
    if (typeof value !== 'string') return undefined;
    const amount = decimalQuantity(percentage ? value.slice(0, -1) : value);
    if (percentage) {
      if (!positivePercentage.test(value))
        issues.push(issue('percentage', entry(index), 'must be a positive decimal percentage'));
      return value.endsWith('%') ? amount : undefined;
    }
    if (amount === undefined) issues.push(issue('value', entry(index), 'must be a decimal value'));
    else if (index > 0 && index < end && !signed.test(value))
      issues.push(issue('signed-value', entry(index), 'must start with a plus or minus sign'));
    return amount;
  });
  if (!amounts.length || !amounts.every((amount) => amount !== undefined)) return;
  const sum = (percentage ? amounts : amounts.slice(0, end)).reduce((a, b) => a + b, 0n);
  if (sum !== (percentage ? 100n * unit : amounts[end]))
    issues.push(issue(rule.code, percentage ? path : entry(end), rule.message));
}

function listIssues(
  rule: SceneRule,
  source: readonly unknown[],
  target: readonly unknown[],
  issues: SceneIssue[],
): void {
  const path = `data.${rule.path}`;
  const report = (at = path) => issues.push(issue(rule.code, at, rule.message));
  if (!('field' in rule)) return;
  if (rule.kind === 'candidate-pick') {
    const pick = target[rule.index];
    if (typeof pick === 'string' && !source.some((row) => fieldValue(row, rule.field) === pick))
      report(`${path}[${String(rule.index)}]`);
    return;
  }
  const cells = target.map((row) => fieldValue(row, rule.field));
  if (rule.kind === 'percentage-total') {
    const total = cells.reduce<bigint>((sum, cell) => {
      if (
        typeof cell !== 'string' ||
        !sceneTextPattern(codeTextFormats.percentage.source)?.test(cell)
      )
        return sum;
      return sum + (decimalQuantity(cell.slice(0, -1)) ?? 0n);
    }, 0n);
    if (total > 100n * unit) report();
    return;
  }
  const seen = new Set<string>();
  cells.forEach((value, index) => {
    const at = `${path}[${String(index)}].${rule.field}`;
    if (
      rule.kind === 'row-index' &&
      typeof value === 'number' &&
      Number.isInteger(value) &&
      (value < 0 || value >= source.length)
    )
      report(at);
    if (rule.kind === 'row-length' && Array.isArray(value) && value.length !== source.length)
      report(at);
    if (rule.kind === 'row-unique' && typeof value === 'string') {
      if (seen.has(value)) report(at);
      seen.add(value);
    }
  });
}

/** Parse and bound plain JSON before examining its fields. */
export function readSceneInput(
  input: unknown,
):
  | { readonly ok: true; readonly value: Record<string, unknown> }
  | { readonly ok: false; readonly issues: readonly SceneIssue[] } {
  let value = input;
  if (typeof input === 'string') {
    if (input.length > bytes || encoder.encode(input).length > bytes)
      return { ok: false, issues: [oversized] };
    try {
      value = JSON.parse(input) as unknown;
    } catch {
      return { ok: false, issues: [issue('json', '', 'spec must be valid JSON')] };
    }
  }
  if (!isRecord(value)) return { ok: false, issues: [issue('type', '', 'spec must be an object')] };
  const unsafe = safeInput(value);
  if (unsafe) return { ok: false, issues: [unsafe] };
  if (encoder.encode(JSON.stringify(value)).length > bytes)
    return { ok: false, issues: [oversized] };
  return { ok: true, value };
}

/** Validate plain scene data without touching the DOM or invoking scene builders. */
export function validateScene<Data>(
  descriptor: SceneDescriptor | undefined,
  input: unknown,
  locale = 'en',
): SceneValidation<Data> {
  const parsed = readSceneInput(input);
  return parsed.ok ? validateSceneData(descriptor, parsed.value, locale) : parsed;
}

/** Validate the fields of a spec that has passed readSceneInput. */
export function validateSceneData<Data>(
  descriptor: SceneDescriptor | undefined,
  value: Record<string, unknown>,
  locale = 'en',
): SceneValidation<Data> {
  const issues: SceneIssue[] = [];
  if (!descriptor) {
    issues.push(issue('scene-type', 'type', 'must name a supported scene type'));
  } else if (value['type'] !== descriptor.id) {
    issues.push(
      issue('scene-type', 'type', `must be "${descriptor.id}" for ki-scene-${descriptor.id}`),
    );
  }
  for (const key of Object.keys(value).sort()) {
    if (key !== 'type' && key !== 'data' && key !== 'say')
      issues.push(
        issue(
          'unknown-field',
          key,
          descriptor ? `is not a field of ${descriptor.id}` : 'is not a scene field',
        ),
      );
  }
  const data = value['data'];
  if (!isRecord(data)) issues.push(issue('type', 'data', 'must be an object'));
  else if (descriptor) {
    checkObject(descriptor.fields, data, 'data', descriptor.id, issues);
    for (const rule of descriptor.rules ?? []) {
      const source = fieldValue(data, rule.source);
      const target = fieldValue(data, rule.path);
      if (Array.isArray(source) && Array.isArray(target)) listIssues(rule, source, target, issues);
      if (rule.kind === 'nonincreasing') {
        if (Array.isArray(target)) {
          checkOrder(
            target,
            (item) => {
              const amount = fieldValue(item, rule.source);
              return typeof amount === 'number' && Number.isFinite(amount) ? amount : undefined;
            },
            (previous, current) => current <= previous,
            (index) =>
              issues.push(
                issue(
                  rule.code,
                  `data.${rule.path}[${String(index)}].${rule.source}`,
                  rule.message,
                ),
              ),
            'reset',
          );
        }
        continue;
      }
      if (rule.kind === 'percent-crossing') checkPercentCrossing(rule, source, issues);
      if (rule.kind === 'stock-balance') checkStockBalance(rule, data, issues);
      if (rule.kind === 'conserved-flow') checkConservedFlow(rule, data, issues);
      let invalid = false;
      if (rule.kind === 'measurement-unit' && Array.isArray(source)) {
        const endpoints = [
          [rule.left, measurementLast],
          [rule.right, measurementFirst],
        ] as const;
        const units = source.flatMap((row: unknown, index) =>
          endpoints.map(([key, pattern]) => {
            const value = fieldValue(row, key);
            const match = typeof value === 'string' ? pattern.exec(value) : null;
            return {
              unit: match ? (match.groups?.['unit'] ?? '') : undefined,
              path: `data.${rule.path}[${String(index)}].${key}`,
            };
          }),
        );
        checkCommonUnit(units, rule.code, rule.message, issues);
      }
      if (rule.kind === 'list-length-offset' && Array.isArray(source) && Array.isArray(target)) {
        invalid = target.length !== source.length + rule.offset;
      }
      if (
        rule.kind === 'number-max-offset' &&
        typeof source === 'number' &&
        Number.isFinite(source) &&
        typeof target === 'number' &&
        Number.isFinite(target)
      ) {
        invalid = target > source + rule.offset;
      }
      if (
        rule.kind === 'word-index' &&
        typeof source === 'string' &&
        typeof target === 'number' &&
        Number.isInteger(target)
      ) {
        let segmenter: Intl.Segmenter;
        try {
          segmenter = new Intl.Segmenter(locale, { granularity: 'word' });
        } catch {
          segmenter = new Intl.Segmenter('en', { granularity: 'word' });
        }
        const count = Array.from(segmenter.segment(source)).filter(
          ({ isWordLike }) => isWordLike,
        ).length;
        invalid = target < 0 || target >= count;
      }
      if (invalid) issues.push(issue(rule.code, `data.${rule.path}`, rule.message));
    }
    for (const rule of descriptor.quantityRules ?? []) {
      const items = fieldValue(data, rule.path);
      if (Array.isArray(items)) checkQuantityList(rule, items, issues);
    }
  }
  const captions = value['say'];
  if (!Array.isArray(captions)) {
    issues.push(issue('type', 'say', 'must be a list of strings, one per step'));
  } else {
    const expected = descriptor && sceneSchedule(descriptor, data).steps.length;
    if (expected !== undefined && captions.length !== expected)
      issues.push(
        issue(
          'caption-count',
          'say',
          `needs ${String(expected)} lines, one per step (got ${String(captions.length)})`,
        ),
      );
    captions.forEach((caption, index) => {
      const path = `say[${String(index)}]`;
      if (typeof caption !== 'string' || !/\S/u.test(caption))
        issues.push(issue('caption', path, 'must be a sentence'));
      else if (Array.from(caption).length > 280)
        issues.push(issue('max-length', path, 'is longer than 280 characters'));
    });
  }
  if (issues.length) return { ok: false, issues };
  return { ok: true, value: structuredClone(value) as unknown as SceneSpec<Data>, issues: [] };
}
