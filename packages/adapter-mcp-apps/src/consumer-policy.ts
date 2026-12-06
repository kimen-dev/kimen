import {
  CATALOG_SCHEMA_VERSION,
  type Catalog,
  type CatalogEntry,
  getCatalogEntry,
  restoreCatalog,
} from '@kimen/catalog';

function canonicalData(value: unknown): string {
  return JSON.stringify(value, (_key: string, field: unknown) =>
    field !== null && typeof field === 'object' && !Array.isArray(field)
      ? Object.fromEntries(
          (Object.entries(field) as [string, unknown][]).sort(([a], [b]) =>
            a < b ? -1 : a > b ? 1 : 0,
          ),
        )
      : field,
  );
}

// The built-in catalog keeps guidance separate from its structural entries.
// Compare the parts that decide what the renderer accepts and dispatches.
function contract(entry: CatalogEntry): string {
  return canonicalData({
    actionDetails: entry.actionDetails,
    activationEvent: entry.activationEvent,
    events: Object.keys(entry.events).sort(),
    props: Object.fromEntries(
      Object.entries(entry.props).map(([name, constraint]) => [
        name,
        Object.fromEntries(Object.entries(constraint).filter(([key]) => key !== 'description')),
      ]),
    ),
    slots: Object.keys(entry.slots).sort(),
  });
}

export function snapshotSurfaceCatalog(input: unknown): Catalog {
  const registered = restoreCatalog(input);
  if (!registered.ok) {
    const details = registered.issues.map(({ path, message }) => `${path}: ${message}`);
    throw new TypeError(`Invalid MCP Apps catalog. ${details.join(' ')}`);
  }
  const { catalog } = registered;
  if (catalog.catalogSchemaVersion !== CATALOG_SCHEMA_VERSION) {
    throw new TypeError('MCP Apps requires a catalog at the supported schema version');
  }
  for (const [tag, entry] of Object.entries(catalog.components)) {
    const canonical = getCatalogEntry(tag);
    if (canonical === undefined ? tag.startsWith('ki-') : contract(entry) !== contract(canonical)) {
      throw new TypeError(`MCP Apps catalog cannot replace the built-in contract for ${tag}`);
    }
  }
  return catalog;
}
