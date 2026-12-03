import {
  type Catalog,
  type CatalogEntry,
  type CatalogPropConstraint,
  deepFreeze,
} from './validate.js';

const narrowed = /* @__PURE__ */ new WeakMap<Catalog, ReadonlyMap<string, readonly string[]>>();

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

/** Reads the copyable restriction marker without evaluating an accessor. */
export function catalogRestriction(catalog: object): boolean | null {
  try {
    const marker = Object.getOwnPropertyDescriptor(catalog, 'restricted');
    if (marker && !('value' in marker)) return null;
    if (marker?.value === true) return true;
    return hasDataProperties(catalog) ? false : null;
  } catch {
    return null;
  }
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

// Scene contracts carry an executable validator for local rendering. Keep it
// callable in the original restriction and out of serialized artifact data.
function copyCatalogData<T>(data: T): T {
  if (data === null || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data.map(copyCatalogData) as T;
  const copy = {};
  for (const [key, value] of Object.entries(data)) {
    Object.defineProperty(copy, key, {
      enumerable: typeof value !== 'function',
      value: copyCatalogData(value),
    });
  }
  return copy as T;
}

/** Creates an explicitly restricted catalog from the host's filtered component map. */
export function restrictCatalog(catalog: Catalog, components: Catalog['components']): Catalog {
  const result = deepFreeze(copyCatalogData<Catalog>({ ...catalog, components, restricted: true }));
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
