import type { A2uiProtocolFamily } from './coverage.js';
import type { Dialect } from './dialect.js';

/** The versioned A2UI catalog projected from @kimen/catalog. */
export const KIMEN_A2UI_CATALOG_ID = 'https://kimen.dev/a2ui/catalogs/kimen/v1.json';

/** The separate schema negotiated by the 0.9.1 and 0.9 envelopes. */
export const KIMEN_A2UI_V091_CATALOG_ID = 'https://kimen.dev/a2ui/catalogs/kimen/v1-v0.9.1.json';

export function kimenCatalogId(dialect: Dialect | A2uiProtocolFamily): string {
  const family = typeof dialect === 'string' ? dialect : dialect.protocol.family;
  return family === '1.0' ? KIMEN_A2UI_CATALOG_ID : KIMEN_A2UI_V091_CATALOG_ID;
}

/** Opt-in Animation feeds for the two wire families. */
export const KIMEN_A2UI_ANIMATION_CATALOG_ID =
  'https://kimen.dev/a2ui/catalogs/kimen/animation-v1.json';
export const KIMEN_A2UI_ANIMATION_V091_CATALOG_ID =
  'https://kimen.dev/a2ui/catalogs/kimen/animation-v1-v0.9.1.json';

export function animationCatalogId(dialect: Dialect | A2uiProtocolFamily): string {
  const family = typeof dialect === 'string' ? dialect : dialect.protocol.family;
  return family === '1.0' ? KIMEN_A2UI_ANIMATION_CATALOG_ID : KIMEN_A2UI_ANIMATION_V091_CATALOG_ID;
}

/** Component names are identifiers on the wire and tags inside the renderer. */
export function kimenWireName(tag: string): string {
  return tag
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function kimenTag(wire: string): string | undefined {
  if (!/^[A-Z][A-Za-z0-9]*$/u.test(wire)) return undefined;
  const tag = wire.replace(
    /[A-Z]/gu,
    (letter, offset: number) => (offset === 0 ? '' : '-') + letter.toLowerCase(),
  );
  return kimenWireName(tag) === wire ? tag : undefined;
}

export const V1_COMPONENT_ID = '^[\\p{XID_Start}_][\\p{XID_Continue}]*$';

export function validComponentId(value: string, dialect: Dialect): boolean {
  return !dialect.reservedNamespace || new RegExp(V1_COMPONENT_ID, 'u').test(value);
}

export function kimenWireField(name: string): string {
  return name === ''
    ? 'default'
    : name.replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase());
}

export function kimenField(wire: string): string {
  return wire === 'default' ? '' : wire.replace(/[A-Z]/gu, (letter) => '-' + letter.toLowerCase());
}

export const KIMEN_ACCESSIBILITY_FIELDS = {
  label: 'aria-label',
  description: 'aria-description',
  live: 'aria-live',
  hidden: 'aria-hidden',
} as const;

export const ARIA_LIVE_VALUES = ['off', 'polite', 'assertive'] as const;
