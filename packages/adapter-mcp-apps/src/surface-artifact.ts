/** Build and load consumer documents in Node. Browser bundles use the view entry. */
import { createHash } from 'node:crypto';

import type { Catalog } from '@kimen/catalog';

import {
  bindSurfaceArtifact,
  type KimenSurfaceArtifact,
  MANIFEST_ID,
  parseSurfaceManifest,
  type SurfaceArtifactManifest,
} from './artifact-manifest.js';
import { KIMEN_APP_INFO } from './bridge.js';
import { assertSurfaceInline, offlineSurfaceDocument } from './surface-html.js';
import { snapshotSurfaceCatalog } from './consumer-policy.js';

export type { KimenSurfaceArtifact } from './artifact-manifest.js';

/** Trusted build inputs for an offline, versioned View. */
export interface KimenSurfaceArtifactOptions {
  readonly catalog: Catalog;
  readonly icons: readonly string[];
  readonly closedTree?: boolean;
  readonly allowedUrlOrigins?: readonly string[];
  /** A bundled classic script that registers definitions and starts the View. */
  readonly script: string;
  /** The consumer's bundled stylesheet, including any token sheets it needs. */
  readonly style: string;
}

const STYLE_OPEN = '<style>';
const MANIFEST_OPEN = `<script type="application/json" id="${MANIFEST_ID}">`;
const SCRIPT_OPEN = '<script>';

function documentOf(style: string, config: string, script: string): string {
  assertSurfaceInline('script', config);
  return offlineSurfaceDocument(style, script, `${MANIFEST_OPEN}${config}</script>\n`);
}

function inlineText(
  document: string,
  open: string,
  close: string,
  offset: number,
): { text: string; next: number } {
  const start = document.indexOf(open, offset);
  const end = document.indexOf(close, start + open.length);
  if (start === -1 || end === -1) throw new TypeError('Incomplete MCP Apps artifact document');
  return { text: document.slice(start + open.length, end), next: end + close.length };
}

/** Loads an adapter-built document and verifies its offline HTML and CSP before serving it. */
export function readKimenSurfaceArtifact(document: string): KimenSurfaceArtifact {
  const { text: style, next: styleEnd } = inlineText(document, STYLE_OPEN, '</style>', 0);
  const { text: config, next: configEnd } = inlineText(
    document,
    MANIFEST_OPEN,
    '</script>',
    styleEnd,
  );
  const { text: script } = inlineText(document, SCRIPT_OPEN, '</script>', configEnd);
  if (document !== documentOf(style, config, script)) {
    throw new TypeError('MCP Apps artifact does not match its offline document policy');
  }
  const manifest = parseSurfaceManifest(config, KIMEN_APP_INFO.version);
  const catalog = snapshotSurfaceCatalog(manifest.catalog);
  return bindSurfaceArtifact(document, createHash('sha256').update(document).digest('hex'), {
    ...manifest,
    catalog,
    icons: Object.freeze(manifest.icons),
    ...(manifest.allowedUrlOrigins === undefined
      ? {}
      : { allowedUrlOrigins: Object.freeze(manifest.allowedUrlOrigins) }),
  });
}

/** Builds one self-contained HTML artifact from a catalog and the consumer's bundled code and CSS. */
export function createKimenSurfaceArtifact(
  options: KimenSurfaceArtifactOptions,
): KimenSurfaceArtifact {
  const { allowedUrlOrigins, closedTree = false, icons, script, style } = options;
  // The manifest is inert JSON in the View. Escaping '<' keeps catalog prose
  // inside the script data element even when it contains markup examples.
  const manifest: SurfaceArtifactManifest = {
    adapterVersion: KIMEN_APP_INFO.version,
    catalog: snapshotSurfaceCatalog(options.catalog),
    closedTree,
    format: 1,
    icons,
    ...(allowedUrlOrigins === undefined ? {} : { allowedUrlOrigins }),
  };
  const config = JSON.stringify(manifest).replaceAll('<', '\\u003c');
  return readKimenSurfaceArtifact(documentOf(style, config, script));
}
