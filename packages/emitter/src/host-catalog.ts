import {
  type BlockDescription,
  type Catalog,
  chartPlotContracts,
  getCatalogEntry,
  NATIVE_PRIMITIVE_TAGS,
} from '@kimen/catalog';
import { emissionBlocks } from './blocks.js';
import {
  type Derivation,
  type ResolvedEntry,
  failure,
  resolveEntries,
  restrictIcons,
  success,
} from './issues.js';
import type { DerivationOptions } from './schema.js';

/** Options for a restricted or closed host catalog. */
export interface HostOptions extends DerivationOptions {
  readonly closedTree?: boolean;
}

/** Creates an explicitly restricted catalog from the host's filtered component map. */
export function restrictCatalog(catalog: Catalog, components: Catalog['components']): Catalog {
  return { ...catalog, components, restricted: true };
}

export function isNarrowed([tag, { props, guidanceProps }]: ResolvedEntry, stock = false): boolean {
  const base = getCatalogEntry(tag)?.props ?? {};
  const names: readonly string[] =
    !stock && Array.isArray(guidanceProps) ? guidanceProps : Object.keys(base);
  return names.some(
    (name) =>
      !Object.hasOwn(props, name) ||
      (Object.hasOwn(base, name) &&
        base[name]?.values?.some((value) => props[name]?.values?.includes(value) !== true) ===
          true),
  );
}

export function resolveHostEntries(
  catalog: Catalog,
  options: HostOptions,
): Derivation<readonly ResolvedEntry[]> {
  const resolved = resolveEntries(catalog, options.components);
  if (!resolved.ok) return resolved;
  const entries = resolved.artifact.filter(
    ([tag, entry]) =>
      !(options.closedTree === true && NATIVE_PRIMITIVE_TAGS.includes(tag)) &&
      (tag !== 'ki-chart' || chartPlotContracts(entry.props).length > 0),
  );
  if (entries.length === 0) {
    return failure([
      {
        code: 'empty-subset',
        message: 'a component subset must name at least one component',
        path: 'options.components',
      },
    ]);
  }
  return options.icons === undefined ? success(entries) : restrictIcons(entries, options.icons);
}

export function hostBlocks(
  entries: readonly ResolvedEntry[],
  { closedTree, icons }: HostOptions,
): BlockDescription[] {
  return closedTree === true
    ? []
    : emissionBlocks(
        entries.filter((entry) => !isNarrowed(entry, true)),
        icons,
      );
}
