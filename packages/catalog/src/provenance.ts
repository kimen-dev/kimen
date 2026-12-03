import { type Catalog, type CatalogEntry, deepFreeze } from './validate.js';

const verifiedCatalogs = /* @__PURE__ */ new WeakSet<Catalog>();

/** Freezes a catalog built from Kimen's generated or validated data. */
export function freezeCatalog<T extends Catalog>(catalog: T): T {
  deepFreeze(catalog);
  verifiedCatalogs.add(catalog);
  return catalog;
}

/** Runs a catalog derivation inside the same boundary that inspects its input. */
export function inspectCatalog<T>(
  catalog: object,
  derive: (restricted: boolean) => T,
): T | undefined {
  try {
    const marker = Object.getOwnPropertyDescriptor(catalog, 'restricted');
    if (marker && !('value' in marker)) return undefined;
    if (marker?.value === true) return derive(true);
    if (verifiedCatalogs.has(catalog as Catalog) || hasDataProperties(catalog))
      return derive(false);
  } catch {
    // Foreign input can throw during inspection or during derivation.
  }
  return undefined;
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
  for (const [key, value] of Object.entries(data)) {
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
