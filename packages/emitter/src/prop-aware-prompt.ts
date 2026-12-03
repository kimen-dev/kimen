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
  const prompt = formatCatalogPrompt(catalog, options, filter);
  if (!prompt.ok) return prompt;
  const entries = resolveEntries(catalog, options);
  if (!entries.ok) return entries;
  if (mode === undefined && options.closedTree !== true && !entries.artifact.some(isNarrowed)) {
    return prompt;
  }
  const lines = compositionGuidance(entries.artifact);
  return lines.length === 0
    ? prompt
    : success(`${prompt.artifact}\n\n## Composition\n${lines.join('\n')}`);
}
