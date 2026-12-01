import {
  type Catalog,
  type CatalogEntry,
  getCatalogEntry,
  textViolation,
  validateCatalogProp,
} from '@kimen/catalog';

import { isPlainObject, parsePointer } from './data-model.js';
import type { Dialect } from './dialect.js';
import {
  animationCatalogId,
  ARIA_LIVE_VALUES,
  KIMEN_ACCESSIBILITY_FIELDS,
  kimenCatalogId,
  kimenField,
  kimenTag,
  kimenWireField,
  validComponentId,
} from './kimen-wire.js';
import type { A2uiComponent } from './protocol.js';
import type { A2uiDiagnostic } from './translate.js';
import { resolveDynamic, type ValueContext } from './values.js';

/** Per-component selection is part of the 1.0 envelope. */
export function componentCatalog(
  component: A2uiComponent,
  dialect: Dialect,
  defaultId: string | undefined,
): unknown {
  return (dialect.reservedNamespace ? component['@catalogId'] : undefined) ?? defaultId;
}

/** Resolve the wire catalogue and its allowed entry lookup in one place. */
export function resolveKimenCatalog(
  selected: unknown,
  dialect: Dialect,
  supplied: Catalog | undefined,
): ((tag: string) => CatalogEntry | undefined) | undefined {
  if (selected === kimenCatalogId(dialect)) return getCatalogEntry;
  if (selected !== animationCatalogId(dialect) || !supplied) return undefined;
  return (tag) => (Object.hasOwn(supplied.components, tag) ? supplied.components[tag] : undefined);
}

const extensionFields = ['id', 'component', 'props', 'slots', 'action', 'events'];

/**
 * Checks the closed extension vocabulary at receipt, including components
 * buffered before the root. Resolved values go through the neutral guardrail.
 */
export function checkKimenComponent(
  body: A2uiComponent,
  dialect: Dialect,
  catalogId: string | undefined,
  entryFor: (tag: string) => CatalogEntry | undefined,
  sceneIssues: A2uiDiagnostic[],
): A2uiDiagnostic | null {
  const { id, component } = body;
  const rejected = (key: string, rule: string, message: string): A2uiDiagnostic => ({
    message,
    path: `/components/${id}/${key}`,
    rule,
  });
  if (!validComponentId(id, dialect))
    return rejected('id', 'malformed-message', 'invalid A2UI component ID');
  const tag = kimenTag(component);
  const entry = tag === undefined ? undefined : entryFor(tag);
  if (tag === undefined || entry === undefined) {
    return rejected('component', 'unknown-component', `${component} is outside the Kimen catalog`);
  }

  const metadata = dialect.reservedNamespace
    ? ['@catalogId', '@accessibility', '@metadata']
    : ['accessibility'];
  for (const key of Object.keys(body)) {
    if (!extensionFields.includes(key) && !metadata.includes(key)) {
      return rejected(key, 'unknown-property', `${component} does not declare "${key}"`);
    }
  }

  const values: ValueContext = {
    catalogId,
    checking: true,
    dialect,
    locale: undefined,
    model: undefined,
    scope: [],
  };
  const checkValue = (raw: unknown, key: string, literal = false): A2uiDiagnostic | null => {
    const checked = resolveDynamic(raw, values, { literal });
    if (checked.ok) return null;
    return rejected(
      key,
      checked.reason === 'malformed' ? 'malformed-message' : checked.reason,
      checked.detail,
    );
  };
  const checkText = (raw: unknown, key: string): A2uiDiagnostic | null => {
    if (typeof raw !== 'string' && !isPlainObject(raw)) {
      return rejected(key, 'malformed-message', 'expected a string, binding or function');
    }
    return checkValue(raw, key);
  };
  const accessibilityKey = dialect.reservedNamespace ? '@accessibility' : 'accessibility';
  const accessibility = body[accessibilityKey];
  if (accessibility !== undefined) {
    if (!isPlainObject(accessibility)) {
      return rejected(accessibilityKey, 'malformed-message', 'accessibility must be an object');
    }
    for (const [field, raw] of Object.entries(accessibility)) {
      if (!Object.hasOwn(KIMEN_ACCESSIBILITY_FIELDS, field)) {
        return rejected(
          `${accessibilityKey}/${field}`,
          'unknown-property',
          'unknown accessibility field',
        );
      }
      const key = `${accessibilityKey}/${field}`;
      if (field === 'hidden' || field === 'live') {
        if (isPlainObject(raw)) {
          const invalid = checkValue(raw, key);
          if (invalid !== null) return invalid;
        } else if (
          field === 'hidden'
            ? typeof raw !== 'boolean'
            : !ARIA_LIVE_VALUES.some((mode) => mode === raw)
        ) {
          return rejected(key, 'malformed-message', 'invalid accessibility value');
        }
      } else {
        const invalid = checkText(raw, key);
        if (invalid !== null) return invalid;
      }
    }
  }
  if (body['@metadata'] !== undefined && !isPlainObject(body['@metadata'])) {
    return rejected('@metadata', 'malformed-message', '@metadata must be an object');
  }

  for (const [field, declared, rule] of [
    ['props', entry.props, 'unknown-property'],
    ['slots', entry.slots, 'unknown-slot'],
    ['events', entry.events, 'undeclared-event'],
  ] as const) {
    const value = body[field];
    if (value === undefined) {
      continue;
    }
    if (!isPlainObject(value)) {
      return rejected(field, 'malformed-message', `${component} ${field} must be an object`);
    }
    for (const key of Object.keys(value)) {
      const name = kimenField(key);
      if (!Object.hasOwn(declared, name) || kimenWireField(name) !== key) {
        return rejected(
          `${field}/${key}`,
          rule,
          `${component} does not declare "${key}" in ${field}`,
        );
      }
    }
  }
  for (const [name, prop] of Object.entries(entry.props)) {
    if (prop.required === true && !Object.hasOwn(body['props'] ?? {}, kimenWireField(name))) {
      return rejected(`props/${name}`, 'missing-required-prop', `${component} requires "${name}"`);
    }
  }
  for (const [name, raw] of Object.entries(body['props'] ?? {})) {
    const key = `props/${name}`;
    const neutral = kimenField(name);
    const constraint = entry.props[neutral];
    if (constraint === undefined) continue;
    if (constraint.scene !== undefined) {
      if (typeof raw !== 'string')
        return rejected(key, 'invalid-prop-type', 'expected a literal scene spec string');
      for (const { path, code, message } of constraint.scene.issues(raw)) {
        const field = path.replaceAll('~', '~0').replaceAll('/', '~1');
        sceneIssues.push(rejected(field ? `${key}/${field}` : key, code, message));
      }
      continue;
    }
    if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
      const invalid = validateCatalogProp(tag, neutral, raw, constraint);
      if (invalid !== undefined) return rejected(key, invalid.code, invalid.message);
      if (
        (constraint.format === 'idref' || neutral === 'commandfor') &&
        typeof raw === 'string' &&
        !validComponentId(raw, dialect)
      ) {
        return rejected(key, 'malformed-message', 'invalid A2UI component reference');
      }
    } else {
      if (!isPlainObject(raw))
        return rejected(key, 'invalid-prop-type', 'expected a scalar, binding or function');
      const invalid = checkValue(raw, key);
      if (invalid !== null) return invalid;
    }
  }
  for (const [name, raw] of Object.entries(body['slots'] ?? {})) {
    const key = `slots/${name}`;
    if (Array.isArray(raw)) {
      for (const [index, child] of raw.entries()) {
        const at = `${key}/${String(index)}`;
        if (typeof child === 'string') {
          if (!validComponentId(child, dialect))
            return rejected(at, 'malformed-message', 'invalid A2UI child ID');
          continue;
        }
        const problem = textViolation(tag);
        if (
          !isPlainObject(child) ||
          Object.keys(child).length !== 1 ||
          !Object.hasOwn(child, 'text')
        ) {
          return rejected(at, 'malformed-message', 'expected a component ID or text');
        }
        if (problem !== null) return rejected(at, 'invalid-child', problem);
        const invalid = checkText(child['text'], at);
        if (invalid !== null) return invalid;
      }
    } else if (
      isPlainObject(raw) &&
      Object.keys(raw).length === 2 &&
      typeof raw['componentId'] === 'string' &&
      validComponentId(raw['componentId'], dialect) &&
      typeof raw['path'] === 'string'
    ) {
      const pointer = parsePointer(raw['path']);
      if (!pointer.ok)
        return rejected(
          key,
          pointer.reason === 'forbidden-key' ? pointer.reason : 'malformed-message',
          pointer.detail,
        );
    } else {
      return rejected(key, 'malformed-message', 'expected a slot child list or template');
    }
  }
  const action = body['action'];
  const events = body['events'];
  if (action !== undefined && events !== undefined) {
    return rejected('events', 'malformed-message', 'use action or events on one component');
  }
  if (
    action !== undefined &&
    entry.activationEvent === undefined &&
    Object.keys(entry.events).length !== 1
  ) {
    return rejected('action', 'action-not-allowed', `${component} has no default activation event`);
  }
  if (isPlainObject(events) && Object.keys(events).length === 0) {
    return rejected('events', 'malformed-message', 'events must bind at least one declared event');
  }
  const bindings =
    action === undefined ? Object.entries(events ?? {}) : [['action', action] as const];
  for (const [name, raw] of bindings) {
    const key = action === undefined ? `events/${name}` : name;
    if (isPlainObject(raw) && Object.hasOwn(raw, 'functionCall')) {
      return rejected(key, 'forbidden-function', 'extension actions only send events');
    }
    const event = isPlainObject(raw) && Object.keys(raw).length === 1 ? raw['event'] : undefined;
    const allowed = dialect.reservedNamespace
      ? ['name', 'context', 'userMessage']
      : ['name', 'context'];
    if (
      !isPlainObject(event) ||
      Object.keys(event).some((field) => !allowed.includes(field)) ||
      typeof event['name'] !== 'string' ||
      event['name'] === ''
    ) {
      return rejected(key, 'malformed-message', 'expected an action event with a name');
    }
    const context = event['context'];
    if (context !== undefined) {
      if (!isPlainObject(context))
        return rejected(key, 'malformed-message', 'event context must be an object');
      for (const [field, rawValue] of Object.entries(context)) {
        const invalid = checkValue(rawValue, `${key}/event/context/${field}`, true);
        if (invalid !== null) return invalid;
      }
    }
    if (event['userMessage'] !== undefined) {
      const invalid = checkText(event['userMessage'], `${key}/event/userMessage`);
      if (invalid !== null) return invalid;
    }
  }
  return null;
}
