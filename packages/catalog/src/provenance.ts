import { type Catalog, type CatalogEntry, deepFreeze } from './validate.js';

const verifiedComponents = /* @__PURE__ */ new WeakMap<object, boolean>();

/** Freezes a catalog built from Kimen's generated or validated data. */
export function freezeCatalog<T extends Catalog>(catalog: T, rootEligible = true): T {
  deepFreeze(catalog);
  if (rootEligible) {
    verifiedComponents.set(
      catalog.components,
      Object.getOwnPropertyDescriptor(catalog, 'restricted')?.value === true,
    );
  }
  return catalog;
}

/** Capture one envelope for both registration validation and provenance. */
export function captureCatalogBase(base: Catalog): { data: unknown; rootEligible: boolean } {
  try {
    const descriptors: Record<PropertyKey, PropertyDescriptor> =
      Object.getOwnPropertyDescriptors(base);
    Object.setPrototypeOf(descriptors, null);
    return {
      data: Object.create(Object.getPrototypeOf(base) as object | null, descriptors) as unknown,
      rootEligible:
        descriptors['restricted']?.value !== true &&
        verifiedComponents.get(descriptors['components']?.value as object) === false,
    };
  } catch {
    return { data: undefined, rootEligible: false };
  }
}

/** Runs a catalog derivation inside the same boundary that inspects its input. */
export function inspectCatalog<T>(
  catalog: object,
  derive: (restricted: boolean, snapshot?: Catalog) => T,
): T | undefined {
  try {
    const prototype: unknown = Object.getPrototypeOf(catalog);
    if (prototype !== Object.prototype && prototype !== null) return undefined;
    const descriptors = Object.getOwnPropertyDescriptors(catalog);
    Object.setPrototypeOf(descriptors, null);
    const components: unknown = descriptors['components']?.value;
    if (components === null || typeof components !== 'object') return undefined;
    const issued = verifiedComponents.get(components);
    const restricted = descriptors['restricted']?.value === true || issued === true;
    if (!restricted && issued === undefined) return undefined;
    const data: unknown[] = [];
    for (const key of Reflect.ownKeys(descriptors)) {
      const descriptor = Reflect.get(descriptors, key) as PropertyDescriptor;
      if (!('value' in descriptor)) return undefined;
      if (key !== 'components' || issued === undefined) data.push(descriptor.value);
    }
    if (!hasDataProperties(data)) return undefined;
    // Structured clone rejects proxied envelopes. The local scene callbacks
    // are non-enumerable, so their catalog follows the same path.
    structuredClone(catalog);
    const catalogSchemaVersion: unknown = descriptors['catalogSchemaVersion']?.value;
    const elementsVersion: unknown = descriptors['elementsVersion']?.value;
    if (
      typeof catalogSchemaVersion !== 'string' ||
      (elementsVersion !== undefined && typeof elementsVersion !== 'string')
    )
      return undefined;
    return derive(restricted, {
      catalogSchemaVersion,
      components: components as Catalog['components'],
      ...(elementsVersion === undefined ? {} : { elementsVersion }),
    });
  } catch {
    // Foreign input can throw during inspection or during derivation.
  }
  return undefined;
}

// Structured clone reads enumerable getters, including inside collections.
// Admit local data prototypes and inspect collections with their own intrinsics.
function hasDataProperties(pending: unknown[]): boolean {
  const seen = new WeakSet();
  while (pending.length > 0) {
    const value = pending.pop();
    if (value === null || typeof value !== 'object' || seen.has(value)) continue;
    seen.add(value);
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype === Map.prototype)
      Map.prototype.forEach.call(value, (item, key) => pending.push(item, key));
    else if (prototype === Set.prototype)
      Set.prototype.forEach.call(value, (item) => pending.push(item));
    else if (prototype !== null && prototype !== Object.prototype && prototype !== Array.prototype)
      return false;
    const descriptors = Object.getOwnPropertyDescriptors(value);
    for (const key of Reflect.ownKeys(descriptors)) {
      const descriptor = Reflect.get(descriptors, key) as PropertyDescriptor;
      if (!('value' in descriptor)) return false;
      pending.push(descriptor.value);
    }
  }
  return true;
}

// Scene contracts carry an executable validator for local rendering. Keep it
// callable in the original restriction and out of serialized artifact data.
function copyCatalogData<T>(data: T): T {
  if (data === null || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data.map(copyCatalogData) as T;
  const copy = {};
  for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(data))) {
    const value: unknown = descriptor.value;
    if (!descriptor.enumerable && typeof value !== 'function') continue;
    Object.defineProperty(copy, key, {
      enumerable: typeof value !== 'function',
      value: copyCatalogData(value),
    });
  }
  return copy as T;
}

function restrictEntry(entry: CatalogEntry, before: CatalogEntry | undefined): CatalogEntry {
  const narrowed = new Set<string>();
  const props = Object.fromEntries(
    Object.entries(entry.props).map(([name, constraint]) => {
      const previous = before?.props[name]?.values;
      const { values, default: fallback, ...rest } = constraint;
      if (
        values &&
        previous?.some((value) => !values.includes(value)) &&
        !(entry.tag === 'ki-chart' && name === 'type')
      ) {
        narrowed.add(name);
      }
      return [
        name,
        values && typeof fallback === 'string' && !values.includes(fallback)
          ? { ...rest, values }
          : constraint,
      ] as const;
    }),
  );
  for (const name of Object.keys(before?.props ?? {})) {
    if (!Object.hasOwn(props, name)) narrowed.add(name);
  }
  const approvals =
    entry.propGuidance ?? (before?.props['spec']?.scene ? before.propGuidance : undefined);
  if (entry.guidanceProps === undefined || narrowed.size === 0) {
    return { ...entry, props, ...(approvals && { propGuidance: approvals }) };
  }
  const reviewed = (approvals ?? []).filter(({ props: fields }) =>
    fields.every((name) => Object.hasOwn(props, name) && !narrowed.has(name)),
  );
  const keep = (field: string, text: string) =>
    (text.match(/\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu) ?? [])
      .filter((sentence) =>
        reviewed.some((binding) => binding.field === field && binding.text === sentence),
      )
      .join(' ');
  const fields = (group: string, sources: Readonly<Record<string, string>>) =>
    Object.fromEntries(
      Object.entries(sources).map(([name, text]) => [name, keep(`${group}.${name}`, text)]),
    );
  return {
    ...entry,
    description: keep('description', entry.description),
    whenToUse: keep('whenToUse', entry.whenToUse),
    whenNotToUse: keep('whenNotToUse', entry.whenNotToUse),
    props: Object.fromEntries(
      Object.entries(props).map(([name, prop]) => [
        name,
        { ...prop, description: keep(`props.${name}`, prop.description) },
      ]),
    ),
    events: fields('events', entry.events),
    slots: fields('slots', entry.slots),
    propGuidance: reviewed,
  };
}

/** Creates an explicitly restricted catalog from the host's filtered component map. */
export function restrictCatalog(catalog: Catalog, components: Catalog['components']): Catalog {
  const selected = Object.fromEntries(
    Object.entries(components).map(([tag, entry]) => [
      tag,
      restrictEntry(
        entry,
        Object.hasOwn(catalog.components, tag) ? catalog.components[tag] : undefined,
      ),
    ]),
  );
  return freezeCatalog(
    copyCatalogData<Catalog>({ ...catalog, components: selected, restricted: true }),
  );
}
