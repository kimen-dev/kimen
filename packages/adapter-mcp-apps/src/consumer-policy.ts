import {
  CATALOG_SCHEMA_VERSION,
  type Catalog,
  type CatalogEntry,
  getCatalogEntry,
  snapshotUiData,
} from '@kimen/catalog';

const CATALOG_MAX_BYTES = 8 * 1024 * 1024;

function freezeData<T>(data: T): T {
  if (data !== null && typeof data === 'object') {
    for (const value of Object.values(data)) freezeData(value);
    Object.freeze(data);
  }
  return data;
}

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function snapshotSurfaceCatalog(input: unknown): Catalog {
  const { data, issues } = snapshotUiData(input, CATALOG_MAX_BYTES);
  if (
    issues.length > 0 ||
    !isRecord(data) ||
    data['catalogSchemaVersion'] !== CATALOG_SCHEMA_VERSION ||
    !isRecord(data['components'])
  ) {
    throw new TypeError('MCP Apps requires a data-only catalog at the supported schema version');
  }
  for (const [tag, entry] of Object.entries(data['components'])) {
    if (!isRecord(entry) || tag !== entry['tag']) {
      throw new TypeError(`Invalid MCP Apps catalog entry: ${tag}`);
    }
    const canonical = getCatalogEntry(tag);
    if (
      canonical === undefined
        ? tag.startsWith('ki-')
        : contract(entry as unknown as CatalogEntry) !== contract(canonical)
    ) {
      throw new TypeError(`MCP Apps catalog cannot replace the built-in contract for ${tag}`);
    }
  }
  return freezeData(data) as unknown as Catalog;
}
