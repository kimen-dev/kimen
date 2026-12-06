import { isDeepStrictEqual } from 'node:util';

import { defineKimenSurface, type KimenSurfaceArtifact } from '@kimen/adapter-mcp-apps';
import {
  type Catalog,
  type CatalogPropConstraint,
  catalogData,
  NATIVE_PRIMITIVE_TAGS,
  restrictCatalog,
  validateCatalogProp,
} from '@kimen/catalog';
import type { HostOptions } from '@kimen/emitter/compact';

import type { KimenServerOptions, NativeDiscoverySurface } from './api/server.js';

interface DiscoveryOffer {
  readonly catalog: Catalog;
  readonly apps: ReturnType<typeof defineKimenSurface> | undefined;
  readonly native: NativeDiscoverySurface | undefined;
  readonly emitter: HostOptions;
}

export function discoveryOffer(options: KimenServerOptions | undefined): DiscoveryOffer {
  if (options === undefined) {
    return {
      catalog: catalogData,
      apps: defineKimenSurface(),
      native: undefined,
      emitter: {},
    };
  }
  const catalog = structuredClone(options.catalog);
  const { surface } = options;
  const apps =
    surface && 'document' in surface
      ? defineKimenSurface({ artifact: surface as KimenSurfaceArtifact })
      : undefined;
  const native = surface && 'validate' in surface ? surface : undefined;
  const matching = apps?.catalog ?? native?.catalog;
  if (
    matching &&
    (catalog.catalogSchemaVersion !== matching.catalogSchemaVersion ||
      !isDeepStrictEqual(catalog.components, matching.components))
  ) {
    throw new TypeError('The discovery catalog differs from the surface catalog');
  }
  const closedTree = native !== undefined || apps?.policy?.closedTree === true;
  const icons = apps?.icons;
  const available = Object.entries(catalog.components).flatMap(([tag, entry]) => {
    if (closedTree && NATIVE_PRIMITIVE_TAGS.includes(tag)) return [];
    if (icons?.length === 0 && tag === 'ki-icon') return [];
    const props: Record<string, CatalogPropConstraint> = {};
    for (const [name, prop] of Object.entries(entry.props)) {
      // Probe the same scheme rule for current and legacy URL constraints.
      if (
        (icons?.length === 0 && name === 'icon-name') ||
        validateCatalogProp(tag, name, 'urn:kimen', prop)?.code === 'url-scheme'
      ) {
        if (prop.required) return [];
      } else {
        props[name] = prop;
      }
    }
    return [[tag, { ...entry, props }] as const];
  });
  const effective = restrictCatalog(catalog, Object.fromEntries(available));
  const emitter: HostOptions = { closedTree, ...(icons?.length ? { icons } : {}) };
  return { catalog: effective, apps, native, emitter };
}
