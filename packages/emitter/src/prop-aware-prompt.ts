import type { Catalog, CatalogEntry } from '@kimen/catalog';
import { propBindings } from './generated/prop-guidance.js';
import { type Derivation, invalidOption, isRecord, type ResolvedEntry } from './issues.js';
import { formatCatalogPrompt } from './prompt.js';
import type { DerivationOptions } from './schema.js';

export interface PromptOptions extends DerivationOptions {
  /** Suppress sentences that depend on props missing from the host catalog. */
  readonly guidance?: 'available-props';
}

const SENTENCE = /\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu;

function allowedProse(
  entry: CatalogEntry,
  field: string,
  text: string,
  closedTree: boolean,
): string {
  // Registration preserves original prop names. Scene contracts are built-in
  // too, and carry the generated scene schema on their spec prop.
  const scene = Object.hasOwn(entry.props, 'spec') && entry.props['spec']?.scene !== undefined;
  const stock =
    (entry.guidanceProps === undefined || scene) && Object.hasOwn(propBindings, entry.tag)
      ? propBindings[entry.tag]
      : undefined;
  const reviewed = new Set<string>();
  for (const [sourceField, sentence, closedSafe, ...props] of stock ?? []) {
    if (
      sourceField === field &&
      (!closedTree || closedSafe) &&
      props.every((name) => Object.hasOwn(entry.props, name))
    ) {
      reviewed.add(sentence);
    }
  }
  const authored: readonly unknown[] = Array.isArray(entry.propGuidance) ? entry.propGuidance : [];
  for (const binding of authored) {
    if (
      isRecord(binding) &&
      binding['field'] === field &&
      typeof binding['text'] === 'string' &&
      (!closedTree || binding['closedSafe'] === true) &&
      Array.isArray(binding['props']) &&
      binding['props'].every(
        (name: unknown) => typeof name === 'string' && Object.hasOwn(entry.props, name),
      )
    ) {
      reviewed.add(binding['text']);
    }
  }
  return (text.match(SENTENCE) ?? []).filter((sentence) => reviewed.has(sentence)).join(' ');
}

function filterProse(entry: CatalogEntry, closedTree: boolean): CatalogEntry {
  const keep = (field: string, text: string) => allowedProse(entry, field, text, closedTree);
  const fields = (group: string, sources: Readonly<Record<string, string>>) =>
    Object.fromEntries(
      Object.entries(sources).map(([name, text]) => [name, keep(`${group}.${name}`, text)]),
    );
  return {
    ...entry,
    description: keep('description', entry.description),
    whenToUse: keep('whenToUse', entry.whenToUse),
    whenNotToUse: keep('whenNotToUse', entry.whenNotToUse),
    props: Object.fromEntries(
      Object.entries(entry.props).map(([name, prop]) => [
        name,
        { ...prop, description: keep(`props.${name}`, prop.description) },
      ]),
    ),
    events: fields('events', entry.events),
    slots: fields('slots', entry.slots),
  };
}

const PROP_GUIDANCE = {
  collectionFields(entries: readonly ResolvedEntry[]): string {
    const candidates = ['checked', 'selected', 'value'];
    const names = entries.map(([, entry]) =>
      candidates.find((name) => Object.hasOwn(entry.props, name)),
    );
    return candidates
      .filter((name) => names.includes(name))
      .map((name) => `\`${name}\``)
      .join(' or ');
  },
  boundActions(entries: readonly ResolvedEntry[]): readonly string[] {
    const byTag = new Map(entries);
    const lines: string[] = [];
    for (const [tag, prop, instruction] of [
      ['ki-button', 'type', 'use `type` "button" on ki-button'],
      ['ki-pagination', 'href-template', 'omit `href-template` on ki-pagination'],
      ['ki-chip', 'removable', 'set `removable` to true on input chips'],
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
  if (mode === undefined) {
    return formatCatalogPrompt(catalog, options, { prose: filterProse });
  }
  if (mode !== 'available-props') {
    return invalidOption('options.guidance', 'guidance must be available-props when provided');
  }
  return formatCatalogPrompt(catalog, options, { ...PROP_GUIDANCE, prose: filterProse });
}
