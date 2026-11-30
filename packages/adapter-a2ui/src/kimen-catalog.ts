import { getCatalogEntry } from '@kimen/catalog';

import { isPlainObject } from './data-model.js';
import type { Dialect } from './dialect.js';
import type { A2uiComponent } from './protocol.js';
import type { A2uiDiagnostic } from './translate.js';

/** The versioned A2UI catalog projected from @kimen/catalog. */
export const KIMEN_A2UI_CATALOG_ID = 'https://kimen.dev/a2ui/catalogs/kimen/v1.json';

/** Per-component selection is part of the 1.0 envelope. */
export function componentCatalog(
  component: A2uiComponent,
  dialect: Dialect,
  defaultId: string | undefined,
): unknown {
  return (dialect.reservedNamespace ? component['@catalogId'] : undefined) ?? defaultId;
}

const extensionFields = ['id', 'component', 'props', 'slots', 'action', 'events'];

/**
 * Checks the closed extension vocabulary at receipt, including components
 * buffered before the root. Resolved values go through the neutral guardrail.
 */
export function checkKimenComponent(body: A2uiComponent, dialect: Dialect): A2uiDiagnostic | null {
  const { id, component } = body;
  const rejected = (key: string, rule: string, message: string): A2uiDiagnostic => ({
    message,
    path: `/components/${id}/${key}`,
    rule,
  });
  const entry = getCatalogEntry(component);
  if (entry === undefined) {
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
      if (!Object.hasOwn(declared, key)) {
        return rejected(
          `${field}/${key}`,
          rule,
          `${component} does not declare "${key}" in ${field}`,
        );
      }
    }
  }
  for (const [name, prop] of Object.entries(entry.props)) {
    if (prop.required === true && !Object.hasOwn(body['props'] ?? {}, name)) {
      return rejected(`props/${name}`, 'missing-required-prop', `${component} requires "${name}"`);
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
  return null;
}
