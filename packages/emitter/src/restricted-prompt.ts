import {
  type CatalogEntry,
  chartPlotContracts,
  isChartPlotField,
  validateCatalogProp,
} from '@kimen/catalog';
import { propBindings } from './generated/prop-guidance.js';
import { isRecord, type ResolvedEntry } from './issues.js';

const BOUND_ACTION_PREFIX = '- For bound actions, ';

const SENTENCE = /\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu;

const totalPlots = chartPlotContracts().length;

function bindingScope(entry: CatalogEntry) {
  const eligible = entry.tag === 'ki-chart' ? chartPlotContracts(entry.props) : undefined;
  return (fields: readonly unknown[], scope: unknown): boolean => {
    if (
      !fields.every(
        (name): name is string => typeof name === 'string' && Object.hasOwn(entry.props, name),
      )
    ) {
      return false;
    }
    if (eligible === undefined) return scope === undefined;
    if (scope === undefined ? eligible.length !== totalPlots : !Array.isArray(scope)) return false;
    return eligible.some(
      ([type, plot]) =>
        (!Array.isArray(scope) || scope.includes(type)) &&
        fields.every(
          (name) =>
            !isChartPlotField(name) ||
            Object.hasOwn(plot.required, name) ||
            Object.hasOwn(plot.optional, name),
        ),
    );
  };
}

function allowedProse(
  entry: CatalogEntry,
  field: string,
  text: string,
  closedTree: boolean,
  applies: ReturnType<typeof bindingScope>,
): string {
  // Registration preserves original prop names. Scene contracts are built-in
  // too, and carry the generated scene schema on their spec prop.
  const scene = Object.hasOwn(entry.props, 'spec') && entry.props['spec']?.scene !== undefined;
  const stock =
    (entry.guidanceProps === undefined || scene) && Object.hasOwn(propBindings, entry.tag)
      ? propBindings[entry.tag]
      : undefined;
  const reviewed = new Set<string>();
  for (const [sourceField, sentence, closedSafe, props, plots] of stock ?? []) {
    if (sourceField === field && (!closedTree || closedSafe) && applies(props, plots)) {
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
      applies(binding['props'], binding['plots'])
    ) {
      reviewed.add(binding['text']);
    }
  }
  return (text.match(SENTENCE) ?? []).filter((sentence) => reviewed.has(sentence)).join(' ');
}

export function filterProse(entry: CatalogEntry, closedTree: boolean): CatalogEntry {
  const applies = bindingScope(entry);
  const keep = (field: string, text: string) =>
    allowedProse(entry, field, text, closedTree, applies);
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

export const PROP_GUIDANCE = {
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
    ] as const) {
      if (Object.hasOwn(byTag.get(tag)?.props ?? {}, prop)) {
        lines.push(`${BOUND_ACTION_PREFIX}${instruction}.`);
      }
    }
    return lines;
  },
};

export function compositionGuidance(entries: readonly ResolvedEntry[]): string[] {
  const available = new Map(entries);
  const accepts = (tag: string, name: string, value: string) => {
    const props = available.get(tag)?.props;
    const constraint = props && Object.hasOwn(props, name) ? props[name] : undefined;
    return constraint !== undefined && !validateCatalogProp(tag, name, value, constraint);
  };
  if (
    available.has('ki-sources') &&
    accepts('ki-citation', 'ref', 'reference') &&
    accepts('ki-source', 'source-id', 'reference') &&
    accepts('ki-source', 'title', 'Reference title') &&
    (accepts('ki-source', 'href', 'https://example.com/reference') ||
      accepts('ki-source', 'snippet', 'Reference excerpt'))
  ) {
    return ['- Use the same value in `ki-source.props["source-id"]` and `ki-citation.props.ref`.'];
  }
  return [];
}
