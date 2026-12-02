import { type Catalog, type CatalogEntry, catalogData, chartPlotContracts } from '@kimen/catalog';
import { guidanceSynonyms, nativeMarkup, propBindings } from './generated/prop-guidance.js';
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

const SENTENCE = /\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu;
function guidanceWords(text: string): string[] {
  return (
    text
      .replaceAll(/([A-Z]+)([A-Z][a-z])/gu, '$1 $2')
      .replaceAll(/([a-z0-9])([A-Z])/gu, '$1 $2')
      .toLowerCase()
      .match(/[a-z][a-z0-9]*|[0-9]+/gu) ?? []
  ).map((word) =>
    word === 'axes'
      ? 'axis'
      : word.length > 3 && word.endsWith('ies')
        ? `${word.slice(0, -3)}y`
        : word
            .replace(/(?:sses|shes|ches|xes|uses)$/u, (ending) => ending.slice(0, -2))
            .replace(/(?<![siu])s$/u, ''),
  );
}

function removedTerms(entry: CatalogEntry): ReadonlySet<string> {
  const original = Object.hasOwn(builtIn.components, entry.tag)
    ? builtIn.components[entry.tag]
    : undefined;
  const vocabulary: readonly unknown[] = Array.isArray(entry.guidanceProps)
    ? entry.guidanceProps
    : Object.keys(original?.props ?? {});
  return new Set(
    vocabulary
      .filter(
        (name): name is string => typeof name === 'string' && !Object.hasOwn(entry.props, name),
      )
      .flatMap((name) => guidanceWords(name))
      .flatMap((word) => [word, ...guidanceWords((guidanceSynonyms[word] ?? []).join(' '))]),
  );
}

function quoteProps(sentence: string, names: readonly string[]): string {
  return sentence.replaceAll(
    /`[^`]*`|"[a-z][a-z0-9-]*"|'[a-z][a-z0-9-]*'|[a-z][a-z0-9-]*/gu,
    (token) => {
      const name = /^["']/u.test(token) ? token.slice(1, -1) : token;
      return names.includes(name) ? `\`${name}\`` : token;
    },
  );
}

function boundSentences(entry: CatalogEntry, field: string): Map<string, readonly string[]> {
  const builtInSentences = builtInProse(entry, field)?.match(SENTENCE) ?? [];
  const bound = new Map<string, readonly string[]>();
  for (const [source, index, ...names] of propBindings[entry.tag] ?? []) {
    const sentence = builtInSentences[index];
    if (source === field && sentence !== undefined) bound.set(sentence, names);
  }
  return bound;
}

function literalGuidance(entry: CatalogEntry, field: string, text: string): string {
  const bound = boundSentences(entry, field);
  return text
    .replaceAll(SENTENCE, (sentence) =>
      nativeMarkup.test(sentence) || bound.get(sentence)?.includes('$html') ? '' : sentence,
    )
    .trim();
}

function availableGuidance(
  entry: CatalogEntry,
  field: string,
  text: string,
  closedTree: boolean,
): string {
  const bound = boundSentences(entry, field);
  const blocked = removedTerms(entry);
  let prose = text.replaceAll(SENTENCE, (sentence) => {
    const binding = bound.get(sentence);
    if (closedTree && (nativeMarkup.test(sentence) || binding?.includes('$html'))) return '';
    const names = binding?.filter((name) => name !== '$html') ?? [];
    if (
      names.some((name) => !Object.hasOwn(entry.props, name)) ||
      (blocked.size > 0 && guidanceWords(sentence).some((word) => blocked.has(word)))
    )
      return '';
    return quoteProps(sentence, names);
  });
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

function narrowEntry(entry: CatalogEntry): CatalogEntry {
  if (entry.tag !== 'ki-chart') return entry;
  const type = entry.props['type'];
  if (type?.values === undefined) return entry;
  const values = chartPlotContracts(entry.props).map(([name]) => name);
  if (values.length === type.values.length) return entry;
  return { ...entry, props: { ...entry.props, type: { ...type, values } } };
}

const CHART_GUIDANCE = { narrowEntry };
const CLOSED_GUIDANCE = { narrowEntry, prose: literalGuidance };

const PROP_GUIDANCE = {
  prose: availableGuidance,
  narrowEntry,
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
    return formatCatalogPrompt(
      catalog,
      options,
      options.closedTree === true ? CLOSED_GUIDANCE : CHART_GUIDANCE,
    );
  }
  if (mode !== 'available-props') {
    return invalidOption('options.guidance', 'guidance must be available-props when provided');
  }
  return formatCatalogPrompt(catalog, options, PROP_GUIDANCE);
}
