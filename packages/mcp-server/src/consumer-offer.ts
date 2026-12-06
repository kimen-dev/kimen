import { isDeepStrictEqual } from 'node:util';

import {
  defineKimenSurface,
  type KimenSurface,
  type KimenSurfaceArtifact,
} from '@kimen/adapter-mcp-apps';
import {
  type Catalog,
  catalogData,
  NATIVE_PRIMITIVE_TAGS,
  restrictCatalog,
  validateCatalogProp,
} from '@kimen/catalog';
import type { HostOptions } from '@kimen/emitter/compact';

import type { KimenServerOptions, NativeDiscoverySurface } from './api/server.js';

interface DiscoveryOffer {
  readonly catalog: Catalog;
  readonly apps: KimenSurface | undefined;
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
  const icons = apps?.icons ?? native?.icons;
  const available = Object.entries(catalog.components).flatMap(([tag, entry]) => {
    if (closedTree && NATIVE_PRIMITIVE_TAGS.includes(tag)) return [];
    // Use the catalog's own scheme check so older URL props without an explicit
    // format also count. No string URL can pass the server's empty allowlist.
    if (
      Object.entries(entry.props).some(
        ([name, prop]) =>
          prop.required &&
          prop.type === 'string' &&
          validateCatalogProp(tag, name, 'urn:kimen', prop)?.code === 'url-scheme',
      )
    )
      return [];
    if (icons?.length !== 0) return [[tag, entry] as const];
    if (tag === 'ki-icon' || entry.props['icon-name']?.required) return [];
    const props = { ...entry.props };
    delete props['icon-name'];
    return [[tag, { ...entry, props }] as const];
  });
  const effective = restrictCatalog(catalog, Object.fromEntries(available));
  const emitter: HostOptions = { closedTree, ...(icons?.length ? { icons } : {}) };
  return { catalog: effective, apps, native, emitter };
}
