import {
  type Catalog,
  type CatalogEntry,
  catalogNarrowedProps,
  chartPlotContracts,
  chartPlotProfile,
  type ChartPlotContract,
  type ChartPlotProfile,
  dialogActionEvent,
  isChartPlotField,
} from '@kimen/catalog';
import { hostBlocks, type HostOptions, isNarrowed } from './host-catalog.js';
import type { ResolvedEntry } from './issues.js';
import { componentBlock, exampleSpec, formatPrompt, LEGACY_ACTIONS, propLine } from './prompt.js';

interface PropGuidance {
  readonly prose: (
    entry: CatalogEntry,
    closedTree: boolean,
    narrowed?: readonly string[],
  ) => CatalogEntry;
  readonly collectionFields?: (entries: readonly ResolvedEntry[]) => string;
  readonly boundActions?: (entries: readonly ResolvedEntry[]) => readonly string[];
}

// Where an action name alone fires (spec 154): three components pick the
// event from their own state, others declare it or have just one.
const removalEvent = ', ki-remove for removable input,';
const removableInstruction = 'set "removable" to true on input chips';
const chipEvents = (input: boolean) =>
  `an action name fires on ki-change for filter${input ? removalEvent : ''} and ki-activate for assist, based on the chip or parent group type`;

function plotLines(plots: [string, ChartPlotContract][], props: CatalogEntry['props']) {
  const profiles = new Set<ChartPlotProfile>();
  const fields = (constraints: ChartPlotContract['required']) =>
    Object.entries(constraints)
      .filter(([name]) => Object.hasOwn(props, name))
      .map(([name, profile]) => {
        profiles.add(profile);
        return `${name} (${profile})`;
      })
      .join(', ');
  const rows = plots.map(
    ([type, { required, optional }]) =>
      `  - ${type}: required ${fields(required)}; optional ${fields(optional)}`,
  );
  return [
    '- Plots:',
    ...rows,
    '- Plot profiles (JSON Schema):',
    ...Array.from(
      profiles,
      (profile) => `  - ${profile}: ${JSON.stringify(chartPlotProfile(profile))}`,
    ),
  ];
}

function hostComponent(
  [tag, entry]: ResolvedEntry,
  compact: boolean,
  quoteValues: boolean,
  filter: PropGuidance,
  closedTree: boolean,
  filtered: boolean,
  inputChip: boolean,
  narrowed?: readonly string[],
): readonly string[] {
  const chipAction = tag === 'ki-chip' ? chipEvents(inputChip) : undefined;
  if (!filtered) return componentBlock(tag, entry, compact, quoteValues, { action: chipAction });
  const prose = filter.prose(entry, closedTree, narrowed);
  const plots = tag === 'ki-chart' ? chartPlotContracts(entry.props) : undefined;
  const props = Object.entries(prose.props).flatMap(([name, constraint]) => {
    if (plots && isChartPlotField(name)) {
      return constraint.description ? [`  - \`${name}\` — ${constraint.description}`] : [];
    }
    const offered =
      plots && name === 'type'
        ? { ...constraint, values: plots.map(([type]) => type) }
        : { ...constraint };
    delete offered.default;
    return [propLine(name, offered, false, quoteValues)];
  });
  const dialog =
    entry.activationEvent === undefined
      ? dialogActionEvent(tag, Object.keys(entry.events))
      : undefined;
  const action =
    chipAction ??
    (dialog && Object.hasOwn(entry.props, 'confirm-label')
      ? 'an action name fires on ki-confirm when there is a non-blank `confirm-label` and on ki-close otherwise'
      : null);
  return componentBlock(tag, prose, compact, quoteValues, {
    omitEmpty: true,
    profiles: plots ? plotLines(plots, entry.props) : undefined,
    props,
    action,
    activation: dialog,
  });
}

export function formatHostPrompt(
  catalog: Catalog,
  entries: readonly ResolvedEntry[],
  options: HostOptions,
  filter: PropGuidance,
): string {
  const compact = options.verbosity === 'compact';
  const closedTree = options.closedTree === true;
  const narrowed = entries.map(([tag]) => catalogNarrowedProps(catalog, tag));
  const filtered = entries.map(
    (entry, index) => closedTree || narrowed[index] !== undefined || isNarrowed(entry),
  );
  const restricted = catalog.restricted === true || filtered.includes(true);
  const chip = entries.find(([tag]) => tag === 'ki-chip')?.[1];
  const inputChip =
    Object.hasOwn(chip?.props ?? {}, 'removable') &&
    entries.some(
      ([tag, { props }]) =>
        (tag === 'ki-chip' || tag === 'ki-chip-group') && props['type']?.values?.includes('input'),
    );
  const fields =
    filter.collectionFields?.(entries) ?? (restricted ? '' : '"checked", "selected" or "value"');
  const instructions: string[] = [];
  if (compact) {
    if (filter.boundActions) instructions.push(...filter.boundActions(entries));
    else if (!restricted) instructions.push(LEGACY_ACTIONS);
    if ((restricted || filter.boundActions) && inputChip) {
      instructions.push(`- For bound actions, ${removableInstruction}.`);
    }
  }
  if (closedTree) instructions.push('- Use literal component nodes and slot text.');
  return formatPrompt(
    catalog,
    entries.map((entry, index) =>
      hostComponent(
        entry,
        compact,
        options.icons !== undefined,
        filter,
        closedTree,
        filtered[index] === true,
        inputChip,
        narrowed[index],
      ),
    ),
    hostBlocks(entries, options),
    exampleSpec(
      catalog,
      entries.filter(([, entry]) =>
        Object.values(entry.props).every(
          ({ scene }) => !scene || typeof scene.issues === 'function',
        ),
      ),
      closedTree,
    ),
    fields,
    instructions,
  );
}
