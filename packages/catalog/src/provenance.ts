import { catalogStructure } from './generated/catalog-structure.js';
import {
  type Catalog,
  type CatalogEntry,
  type CatalogPropConstraint,
  deepFreeze,
} from './validate.js';

const trusted = /* @__PURE__ */ new WeakSet();
const restrictions = /* @__PURE__ */ new WeakMap<object, boolean | null>();
const narrowed = /* @__PURE__ */ new WeakMap<Catalog, ReadonlyMap<string, readonly string[]>>();

/** Record provenance only at catalog construction, after its contents are known. */
export function rememberCatalog(catalog: Catalog, restricted = false): Catalog {
  trusted.add(catalog);
  if (restricted) restrictions.set(catalog, true);
  return catalog;
}

function propNarrowed(
  name: string,
  original: CatalogPropConstraint,
  props: CatalogEntry['props'],
): boolean {
  if (!Object.hasOwn(props, name)) return true;
  const values = props[name]?.values;
  return (
    original.values?.some(
      (value) => !Array.isArray(values) || !Array.prototype.includes.call(values, value),
    ) === true
  );
}

function narrowsProps(original: CatalogEntry['props'], props: CatalogEntry['props']): boolean {
  return Object.entries(original).some(([name, prop]) => propNarrowed(name, prop, props));
}

interface CatalogSnapshot {
  readonly restricted?: unknown;
  readonly components?: Readonly<Record<string, Partial<CatalogEntry> | null>>;
}

/** Compare a catalog snapshot against the built-in contracts it still offers. */
export function inheritedRestriction(catalog: object, snapshot: CatalogSnapshot): boolean {
  if (trusted.has(catalog)) return restrictions.get(catalog) === true;
  return (
    snapshot.restricted === true ||
    Object.entries(snapshot.components ?? {}).some(([tag, entry]) => {
      const original = Object.hasOwn(catalogStructure.components, tag)
        ? catalogStructure.components[tag]
        : undefined;
      return original !== undefined && narrowsProps(original.props, entry?.props ?? {});
    })
  );
}

/** Recognize a restricted catalog, or return null when it carries non-data members. */
export function catalogRestriction(catalog: object): boolean | null {
  const cached = restrictions.get(catalog);
  if (cached !== undefined) return cached;
  if (trusted.has(catalog)) return false;
  let status: boolean | null = null;
  try {
    if (hasDataProperties(catalog)) status = inheritedRestriction(catalog, catalog);
  } catch {
    // A foreign object can throw during descriptor inspection.
  }
  restrictions.set(catalog, status);
  return status;
}

/** Catalog entries may share arrays or records. Inspect each object once without reading getters. */
function hasDataProperties(catalog: object): boolean {
  const seen = new WeakSet();
  const pending: unknown[] = [catalog];
  while (pending.length > 0) {
    const value = pending.pop();
    if (value === null || typeof value !== 'object' || seen.has(value)) continue;
    seen.add(value);
    const prototype: unknown = Object.getPrototypeOf(value);
    if (
      prototype !== (Array.isArray(value) ? Array.prototype : Object.prototype) &&
      prototype !== null
    ) {
      return false;
    }
    const descriptors = Object.getOwnPropertyDescriptors(value);
    for (const descriptor of Object.values(descriptors)) {
      if (!('value' in descriptor)) return false;
      pending.push(descriptor.value);
    }
  }
  return true;
}

export function inheritCatalogNarrowing(catalog: Catalog, base: Catalog): void {
  const props = narrowed.get(base);
  if (props) narrowed.set(catalog, props);
}

/** Gets the props whose contract was narrowed by restrictCatalog. */
export function catalogNarrowedProps(catalog: Catalog, tag: string): readonly string[] | undefined {
  return narrowed.get(catalog)?.get(tag);
}

/** Creates an explicitly restricted catalog from the host's filtered component map. */
export function restrictCatalog(catalog: Catalog, components: Catalog['components']): Catalog {
  const result = rememberCatalog({ ...catalog, components, restricted: true }, true);
  const changes = new Map<string, readonly string[]>();
  for (const [tag, { props }] of Object.entries(components)) {
    const changed = new Set(catalogNarrowedProps(catalog, tag));
    const before = Object.hasOwn(catalog.components, tag)
      ? catalog.components[tag]?.props
      : undefined;
    for (const [name, prop] of Object.entries(before ?? {})) {
      if (propNarrowed(name, prop, props)) changed.add(name);
    }
    if (changed.size > 0) changes.set(tag, Object.freeze([...changed]));
  }
  narrowed.set(result, changes);
  return result;
}

/** Seal the generated default catalog before recording it. */
export function rememberDefaultCatalog(catalog: Catalog): Catalog {
  return rememberCatalog(deepFreeze(catalog));
}
