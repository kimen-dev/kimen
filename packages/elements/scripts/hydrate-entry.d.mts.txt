import type { HydrateResults, SerializeDocumentOptions } from './renderer.mjs';

export type { HydrateResults, SerializeDocumentOptions };
/** Encodes structured component properties for the paired Stencil runtime. */
export declare function serializeProperty(value: unknown): string | number | boolean;

/**
 * Renders on Node and rejects every Stencil diagnostic, even with partial HTML.
 * Scoped fragments include their structural styles in the returned HTML.
 */
export declare function renderToString(
  html: string,
  options?: SerializeDocumentOptions,
): Promise<HydrateResults & { html: string }>;

/** Resolves the core and deduplicated tag-sheet closure from the production build. */
export declare function tokenStylesheets(tags: Iterable<string>): string[];
