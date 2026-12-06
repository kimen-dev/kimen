import { getIcon } from '#kimen-shared/icon-registry';
import { catalogStructure } from '#kimen-shared/catalog-structure';
import type {
  Catalog,
  CatalogEntry,
  CatalogPropConstraint,
  GenUiOptions,
  GenUiRegistry,
  RenderResult,
} from './genui.js';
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
  const icons = Object.freeze(supplied.icons?.filter(getIcon) ?? []);
  const selected: Record<string, GenUiRegistry[string]> = {};
  const components: Record<string, CatalogEntry> = {};
  registrations: for (const [tag, entry] of Object.entries(supplied.catalog.components)) {
    const registration = Object.hasOwn(registry, tag) && registry[tag];
    if (!registration || nativeRegistrationIssue(tag, entry, registration)) continue;
    if (nativeThemeDiagnostics({ component: tag }, 'root', registry, groups).length) continue;
    const mapping = nativeEntry(tag);
    const builtin = catalogStructure.components[tag]?.props ?? {};
    const glyphName = tag === 'ki-icon' ? 'name' : 'icon-name';
    const props: Record<string, CatalogPropConstraint> = {};
    for (const [name, prop] of Object.entries(entry.props)) {
      if (
        mapping &&
        (!Object.hasOwn(mapping.props, name) ||
          !Object.hasOwn(builtin, name) ||
          prop.format === 'idref')
      ) {
        if (prop.required) continue registrations;
        continue;
      }
      if (name !== glyphName) {
        props[name] = prop;
        continue;
      }
      const values =
        prop.type === 'string' ? icons : icons.filter((icon) => prop.values?.includes(icon));
      if (!values.length) {
        if (prop.required) continue registrations;
        continue;
      }
      props[name] = {
        type: 'enum',
        values,
        description: '',
        required: prop.required === true,
        ...(prop.format && { format: prop.format }),
      };
    }
    const fields = (kind: 'slots' | 'events') =>
      mapping
        ? Object.fromEntries(
            Object.entries(entry[kind]).filter(([name]) => Object.hasOwn(mapping[kind], name)),
          )
        : entry[kind];
    components[tag] = { ...entry, props, slots: fields('slots'), events: fields('events') };
    selected[tag] = registration;
  }
  const catalog: Catalog = Object.freeze({
    ...supplied.catalog,
    restricted: true,
    components: Object.freeze(components),
  });
  // Keep the runtime entries paired with consumer registrations by identity.
  const options = Object.freeze({ ...supplied, closedTree: true, icons, registry: selected });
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
