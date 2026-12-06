import { catalogStructure } from '#kimen-shared/catalog-structure';
import type { Catalog, CatalogEntry, GenUiOptions, RenderResult } from './genui.js';
import type { NativeComponentTag } from './generated/theme-types.js';
import {
  nativeEntry,
  nativeRegistrationIssue,
  nativeThemeDiagnostics,
  prepareNativeSpec,
} from './genui-plan.js';
import { snapshotRegistry } from './genui-surface-registry.js';

/** A native surface's agent vocabulary and the exact options to give its view. */
export interface NativeGenUiOffer {
  readonly catalog: Catalog;
  readonly icons: readonly string[];
  readonly options: GenUiOptions;
  /** Performs the native view's complete preflight without mounting views. */
  readonly validate: (spec: unknown) => RenderResult;
}

/** Selects registered views whose catalog mapping and theme groups are available. */
export function createNativeGenUiOffer(
  supplied: GenUiOptions & { readonly catalog: Catalog },
  loadedThemeGroups: readonly NativeComponentTag[],
): NativeGenUiOffer {
  const registry = snapshotRegistry(supplied.registry);
  const groups = new Set(loadedThemeGroups);
  const icons = Object.freeze([...(supplied.icons ?? [])]);
  const components: Record<string, CatalogEntry> = {};
  for (const [tag, registration] of Object.entries(registry)) {
    if (!registration || !Object.hasOwn(supplied.catalog.components, tag)) continue;
    const entry = supplied.catalog.components[tag];
    if (!entry || nativeRegistrationIssue(tag, entry, registration)) continue;
    if (icons.length === 0 && entry.props['icon-name']?.required) continue;
    if (nativeThemeDiagnostics({ component: tag }, 'root', registry, groups).length) continue;
    const mapping = nativeEntry(tag);
    if (!mapping) {
      components[tag] = entry;
      continue;
    }
    const builtin = Object.hasOwn(catalogStructure.components, tag)
      ? catalogStructure.components[tag]
      : undefined;
    if (!builtin) continue;
    const props = Object.fromEntries(
      Object.entries(entry.props).filter(
        ([name, prop]) =>
          Object.hasOwn(mapping.props, name) &&
          Object.hasOwn(builtin.props, name) &&
          prop.format !== 'idref',
      ),
    );
    if (
      Object.entries(entry.props).some(
        ([name, prop]) => prop.required && !Object.hasOwn(props, name),
      )
    )
      continue;
    const slots = Object.fromEntries(
      Object.entries(entry.slots).filter(([name]) => Object.hasOwn(mapping.slots, name)),
    );
    const events = Object.fromEntries(
      Object.entries(entry.events).filter(([name]) => Object.hasOwn(mapping.events, name)),
    );
    components[tag] = { ...entry, props, slots, events };
  }
  const catalog: Catalog = Object.freeze({
    ...supplied.catalog,
    restricted: true,
    components: Object.freeze(components),
  });
  const options = Object.freeze({ ...supplied, catalog, closedTree: true, icons, registry });
  return {
    catalog,
    icons,
    options,
    validate: (spec) => {
      const { diagnostics, ok } = prepareNativeSpec(spec, options, groups);
      return { diagnostics, ok };
    },
  };
}
