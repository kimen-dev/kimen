import type { Catalog } from '@kimen/catalog';
import { type Derivation, invalidOption, isNarrowed, resolveEntries, success } from './issues.js';
import { formatCatalogPrompt } from './prompt.js';
import { compositionGuidance, filterProse, PROP_GUIDANCE } from './restricted-prompt.js';
import type { DerivationOptions } from './schema.js';

export interface PromptOptions extends DerivationOptions {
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
    return formatCatalogPrompt(catalog, options, filter);
  }
  const entries = resolveEntries(catalog, options);
  if (!entries.ok) return entries;
  const restricted =
    options.closedTree === true ||
    mode !== undefined ||
    entries.artifact.some((entry) => isNarrowed(entry));
  if (!restricted) return formatCatalogPrompt(catalog, options, filter);

  // Composition instructions are derived from the offered endpoints below.
  // Omit legacy prose on those entries even when only their counterpart
  // is narrowed. The closed path already filters every entry.
  const compositionTags = new Set(['ki-button', 'ki-icon-button', 'ki-source', 'ki-citation']);
  const effective =
    options.closedTree === true
      ? catalog
      : {
          ...catalog,
          components: {
            ...catalog.components,
            ...Object.fromEntries(
              entries.artifact
                .filter(([tag]) => compositionTags.has(tag))
                .map(([tag, entry]) => [tag, filterProse(entry, false)]),
            ),
          },
        };
  const prompt = formatCatalogPrompt(effective, options, filter);
  if (!prompt.ok) return prompt;
  const lines = compositionGuidance(entries.artifact);
  return lines.length === 0
    ? prompt
    : success(`${prompt.artifact}\n\n## Composition\n${lines.join('\n')}`);
}
