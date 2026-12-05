import type { Catalog } from '@kimen/catalog';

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

export function parseSurfaceManifest(
  text: string,
  adapterVersion: string,
): SurfaceArtifactManifest {
  const manifest = JSON.parse(text) as Partial<SurfaceArtifactManifest> | null;
  if (
    manifest?.format !== 1 ||
    typeof manifest.closedTree !== 'boolean' ||
    !manifest.catalog ||
    !Array.isArray(manifest.icons) ||
    !manifest.icons.every((name) => typeof name === 'string') ||
    (manifest.allowedUrlOrigins !== undefined &&
      (!Array.isArray(manifest.allowedUrlOrigins) ||
        !manifest.allowedUrlOrigins.every((origin) => typeof origin === 'string')))
  ) {
    throw new TypeError('Invalid MCP Apps artifact manifest');
  }
  if (manifest.adapterVersion !== adapterVersion) {
    throw new TypeError(
      'MCP Apps artifact version differs from the adapter version. Rebuild the View.',
    );
  }
  return manifest as SurfaceArtifactManifest;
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

const manifests = /* @__PURE__ */ new WeakMap<KimenSurfaceArtifact, SurfaceArtifactManifest>();

export function bindSurfaceArtifact(
  document: string,
  version: string,
  manifest: SurfaceArtifactManifest,
): KimenSurfaceArtifact {
  const artifact = Object.freeze({ document, version }) as KimenSurfaceArtifact;
  manifests.set(artifact, manifest);
  return artifact;
}

export function surfaceArtifactManifest(artifact: KimenSurfaceArtifact): SurfaceArtifactManifest {
  const manifest = manifests.get(artifact);
  if (!manifest) throw new TypeError('Expected an MCP Apps artifact built or read by the adapter');
  return manifest;
}
