import { catalogStructure } from './generated/catalog-structure.js';
import { type Catalog, type CatalogEntry, deepFreeze } from './validate.js';

const trusted = /* @__PURE__ */ new WeakSet();
const restrictions = /* @__PURE__ */ new WeakMap<object, boolean | null>();

/** Record provenance only at catalog construction, after its contents are known. */
export function rememberCatalog(catalog: Catalog, restricted = false): Catalog {
  trusted.add(catalog);
  if (restricted) restrictions.set(catalog, true);
  return catalog;
}

export function narrowsProps(
  original: Catalog['components'][string]['props'],
  props: Catalog['components'][string]['props'],
): boolean {
  return Object.entries(original).some(
    ([name, prop]) =>
      !Object.hasOwn(props, name) ||
      prop.values?.some((value) => {
        const values = props[name]?.values;
        return !Array.isArray(values) || !Array.prototype.includes.call(values, value);
      }),
  );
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

/** Creates an explicitly restricted catalog from the host's filtered component map. */
export function restrictCatalog(catalog: Catalog, components: Catalog['components']): Catalog {
  return rememberCatalog({ ...catalog, components, restricted: true }, true);
}

/** Seal the generated default catalog before recording it. */
export function rememberDefaultCatalog(catalog: Catalog): Catalog {
  return rememberCatalog(deepFreeze(catalog));
}
