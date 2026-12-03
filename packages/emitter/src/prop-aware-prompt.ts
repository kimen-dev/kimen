import type { Catalog } from '@kimen/catalog';
import { type HostOptions, isNarrowed, resolveHostEntries } from './host-catalog.js';
import { formatHostPrompt } from './host-prompt.js';
import { type Derivation, invalidOption, success } from './issues.js';
import { compositionGuidance, filterProse, PROP_GUIDANCE } from './restricted-prompt.js';
export { type HostOptions, restrictCatalog } from './host-catalog.js';

export interface PromptOptions extends HostOptions {
  /** Suppress sentences that depend on props missing from the host catalog. */
  readonly guidance?: 'available-props';
}

/** Derives a prompt with optional guidance bound to props available in the catalog. */
export function catalogPrompt(catalog: Catalog, options: PromptOptions = {}): Derivation<string> {
  const mode: string | undefined = options.guidance;
  if (mode !== undefined && mode !== 'available-props') {
    return invalidOption('options.guidance', 'guidance must be available-props when provided');
  }
  const filter =
    mode === undefined ? { prose: filterProse } : { ...PROP_GUIDANCE, prose: filterProse };
  const verbosity: string | undefined = options.verbosity;
  if (verbosity !== undefined && verbosity !== 'compact') {
    return invalidOption('options.verbosity', 'verbosity must be compact when provided');
  }
  const entries = resolveHostEntries(catalog, options);
  if (!entries.ok) return entries;
  const restricted =
    catalog.restricted === true ||
    options.closedTree === true ||
    mode !== undefined ||
    entries.artifact.some((entry) => isNarrowed(entry));
  if (!restricted) return success(formatHostPrompt(catalog, entries.artifact, options, filter));

  // Composition instructions are derived from the offered endpoints below,
  // even when only their counterpart is narrowed.
  const compositionTags = new Set(['ki-button', 'ki-icon-button', 'ki-source', 'ki-citation']);
  const effective =
    options.closedTree === true
      ? entries.artifact
      : entries.artifact.map(
          ([tag, entry]) =>
            [tag, compositionTags.has(tag) ? filterProse(entry, false) : entry] as const,
        );
  const prompt = formatHostPrompt(catalog, effective, options, filter);
  const lines = compositionGuidance(entries.artifact);
  return success(lines.length === 0 ? prompt : `${prompt}\n\n## Composition\n${lines.join('\n')}`);
}
