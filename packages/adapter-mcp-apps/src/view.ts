import { NATIVE_PRIMITIVE_TAGS, selectSpecIcons } from '@kimen/catalog';
import { config } from 'zod/mini';

import { ICON_REGISTRY, MANIFEST_ID, parseSurfaceManifest } from './artifact-manifest.js';
import { createSurfaceBridge, KIMEN_APP_INFO } from './bridge.js';
import { startSurface } from './surface-runtime.js';

/**
 * Opens the MCP Apps handshake from inside an adapter-built consumer document.
 * Call after registering the catalog's custom elements and importing its glyphs.
 */
export function startKimenSurface(): void {
  // Keep the validator from probing for evaluated code under the offline CSP.
  config({ jitless: true });
  const serialized = document.getElementById(MANIFEST_ID)?.textContent;
  if (!serialized) throw new TypeError('Missing MCP Apps artifact manifest');
  const manifest = parseSurfaceManifest(serialized, KIMEN_APP_INFO.version);
  for (const tag of Object.keys(manifest.catalog.components)) {
    if (!NATIVE_PRIMITIVE_TAGS.includes(tag) && customElements.get(tag) === undefined) {
      throw new TypeError(`The MCP Apps artifact is missing the definition for ${tag}`);
    }
  }
  const registry: unknown = Reflect.get(globalThis, ICON_REGISTRY);
  for (const name of manifest.icons) {
    if (!(registry instanceof Map) || !registry.has(name)) {
      throw new TypeError(`The MCP Apps artifact is missing the glyph ${name}`);
    }
  }
  selectSpecIcons(manifest.icons);
  const { catalog, closedTree, allowedUrlOrigins } = manifest;
  startSurface((options) =>
    createSurfaceBridge({ ...options, catalog, closedTree, allowedUrlOrigins }),
  );
}
