import type { Catalog } from '@kimen/catalog';
import { type Derivation, invalidOption } from './issues.js';
import { formatCatalogPrompt } from './prompt.js';
import { filterProse, PROP_GUIDANCE } from './restricted-prompt.js';
import type { DerivationOptions } from './schema.js';

export interface PromptOptions extends DerivationOptions {
  /** Suppress sentences that depend on props missing from the host catalog. */
  readonly guidance?: 'available-props';
}

/** Derives a prompt with optional guidance bound to props available in the catalog. */
export function catalogPrompt(catalog: Catalog, options: PromptOptions = {}): Derivation<string> {
  const mode: string | undefined = options.guidance;
  if (mode === undefined) {
    return formatCatalogPrompt(catalog, options, { prose: filterProse });
  }
  if (mode !== 'available-props') {
    return invalidOption('options.guidance', 'guidance must be available-props when provided');
  }
  return formatCatalogPrompt(catalog, options, { ...PROP_GUIDANCE, prose: filterProse });
}
