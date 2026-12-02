import { type Catalog, type CatalogEntry, catalogData } from '@kimen/catalog';
import { propBindings } from './generated/prop-guidance.js';
import { type Derivation, invalidOption, isRecord, type ResolvedEntry } from './issues.js';
import { formatCatalogPrompt } from './prompt.js';
import type { DerivationOptions } from './schema.js';

export interface PromptOptions extends DerivationOptions {
  /** Suppress sentences that depend on props missing from the host catalog. */
  readonly guidance?: 'available-props';
}

const builtIn: Catalog = catalogData;

function builtInProse(entry: CatalogEntry, field: string): string | undefined {
  const original = Object.hasOwn(builtIn.components, entry.tag)
    ? builtIn.components[entry.tag]
    : undefined;
  if (original === undefined) return undefined;
  if (field === 'description' || field === 'whenToUse' || field === 'whenNotToUse') {
    return original[field];
  }
  const dot = field.indexOf('.');
  const name = field.slice(dot + 1);
  switch (field.slice(0, dot)) {
    case 'props':
      return original.props[name]?.description;
    case 'slots':
      return original.slots[name];
    case 'events':
      return original.events[name];
  }
  return undefined;
}

function availableGuidance(entry: CatalogEntry, field: string, text: string): string {
  let prose = text;
  if (text === builtInProse(entry, field)) {
    const bindings =
      propBindings[entry.tag]?.filter(
        ([name, , ...props]) =>
          name === field && props.some((prop) => !Object.hasOwn(entry.props, prop)),
      ) ?? [];
    if (bindings.length > 0) {
      const sentences = text.match(/\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu) ?? [];
      for (const [, index] of bindings) prose = prose.replaceAll(sentences[index] ?? '', '');
    }
  }
  const authored: readonly unknown[] = Array.isArray(entry.propGuidance) ? entry.propGuidance : [];
  for (const binding of authored) {
    if (
      isRecord(binding) &&
      binding['field'] === field &&
      typeof binding['text'] === 'string' &&
      binding['text'] !== '' &&
      Array.isArray(binding['props']) &&
      binding['props'].some(
        (name: unknown) => typeof name === 'string' && !Object.hasOwn(entry.props, name),
      )
    ) {
      prose = prose.replaceAll(binding['text'], '');
    }
  }
  return prose === text ? text : prose.trim();
}

const PROP_GUIDANCE = {
  prose: availableGuidance,
  boundActions(entries: readonly ResolvedEntry[]): readonly string[] {
    const byTag = new Map(entries);
    const lines: string[] = [];
    for (const [tag, prop, instruction] of [
      ['ki-button', 'type', 'use type "button" on ki-button'],
      ['ki-pagination', 'href-template', 'omit "href-template" on ki-pagination'],
      ['ki-chip', 'removable', 'set "removable" to true on input chips'],
    ] as const) {
      if (Object.hasOwn(byTag.get(tag)?.props ?? {}, prop)) {
        lines.push(`- For bound actions, ${instruction}.`);
      }
    }
    return lines;
  },
};

/** Derives a prompt with optional guidance bound to props available in the catalog. */
export function catalogPrompt(catalog: Catalog, options: PromptOptions = {}): Derivation<string> {
  const mode: string | undefined = options.guidance;
  if (mode === undefined) return formatCatalogPrompt(catalog, options);
  if (mode !== 'available-props') {
    return invalidOption('options.guidance', 'guidance must be available-props when provided');
  }
  return formatCatalogPrompt(catalog, options, PROP_GUIDANCE);
}
