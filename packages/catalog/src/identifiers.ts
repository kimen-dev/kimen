export const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
]);

/**
 * The node id grammar (spec 035 FR-001): lowercase ASCII letters and digits,
 * then up to 63 of those, `-` or `_`. Narrow on purpose — ids are agent
 * data used for lookups in the neutral UI spec, never as DOM ids or selectors.
 */
export const NODE_ID_GRAMMAR = /^[a-z0-9][a-z0-9_-]{0,63}$/u;
