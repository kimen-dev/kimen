import type { Catalog } from '@kimen/catalog';

import { snapshotSurfaceCatalog } from './consumer-policy.js';

export const MANIFEST_ID = 'kimen-surface-manifest';
export const ICON_REGISTRY = Symbol.for('kimen.icon-registry.v1');

export interface SurfaceArtifactManifest {
  readonly format: 1;
  readonly adapterVersion: string;
  readonly catalog: Catalog;
  readonly icons: readonly string[];
  readonly closedTree: boolean;
  readonly allowedUrlOrigins?: readonly string[];
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function parseSurfaceManifest(
  text: string,
  adapterVersion: string,
): SurfaceArtifactManifest {
  const data: unknown = JSON.parse(text);
  if (
    data === null ||
    typeof data !== 'object' ||
    !('format' in data) ||
    data.format !== 1 ||
    !('closedTree' in data) ||
    typeof data.closedTree !== 'boolean' ||
    !('icons' in data) ||
    !isStringArray(data.icons) ||
    !('catalog' in data)
  ) {
    throw new TypeError('Invalid MCP Apps artifact manifest');
  }
  if (!('adapterVersion' in data) || data.adapterVersion !== adapterVersion) {
    throw new TypeError(
      'MCP Apps artifact version differs from the adapter version. Rebuild the View.',
    );
  }
  const allowedUrlOrigins = 'allowedUrlOrigins' in data ? data.allowedUrlOrigins : undefined;
  if (allowedUrlOrigins !== undefined && !isStringArray(allowedUrlOrigins)) {
    throw new TypeError('Invalid MCP Apps artifact URL origins');
  }
  return {
    adapterVersion,
    format: 1,
    catalog: snapshotSurfaceCatalog(data.catalog),
    closedTree: data.closedTree,
    icons: Object.freeze(data.icons),
    ...(allowedUrlOrigins === undefined
      ? {}
      : { allowedUrlOrigins: Object.freeze(allowedUrlOrigins) }),
  };
}

declare const artifactBrand: unique symbol;

/** A versioned, self-contained View produced by the adapter's artifact builder. */
export interface KimenSurfaceArtifact {
  readonly [artifactBrand]: true;
  /** The exact HTML to write to disk or serve. */
  readonly document: string;
  /** The SHA-256 of the entire document. */
  readonly version: string;
}

// Separate bundled copies of the adapter still share artifact provenance in one realm.
const manifestsKey = Symbol.for('kimen.mcp-apps.artifacts.v1');

function manifests(): WeakMap<KimenSurfaceArtifact, SurfaceArtifactManifest> {
  const existing: unknown = Reflect.get(globalThis, manifestsKey);
  if (existing instanceof WeakMap)
    return existing as WeakMap<KimenSurfaceArtifact, SurfaceArtifactManifest>;
  const map = new WeakMap<KimenSurfaceArtifact, SurfaceArtifactManifest>();
  Object.defineProperty(globalThis, manifestsKey, { value: map });
  return map;
}

export function bindSurfaceArtifact(
  document: string,
  version: string,
  manifest: SurfaceArtifactManifest,
): KimenSurfaceArtifact {
  const artifact = Object.freeze({ document, version }) as KimenSurfaceArtifact;
  manifests().set(artifact, manifest);
  return artifact;
}

export function surfaceArtifactManifest(
  artifact: KimenSurfaceArtifact,
  version: string,
): SurfaceArtifactManifest {
  const manifest = manifests().get(artifact);
  if (!manifest) throw new TypeError('Expected an MCP Apps artifact built or read by the adapter');
  if (manifest.adapterVersion !== version)
    throw new TypeError(
      'MCP Apps artifact version differs from the adapter version. Rebuild the View.',
    );
  return manifest;
}
