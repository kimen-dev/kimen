/**
 * Model-facing prompt derivation (spec 033, FR-001): judgment lives here —
 * usage guidance verbatim, composition rules, one example that validates
 * against the same catalog (S8) — while the JSON Schema carries shape
 * (research D3). Deterministic text (S11), version-stamped (S10).
 */
import type { Catalog, CatalogEntry, CatalogPropConstraint, UiSpecNode } from '@kimen/catalog';
import {
  chartPlotContracts,
  chartPlotProfile,
  type ChartPlotContract,
  type ChartPlotProfile,
  COLLECT_MAX_ENTRIES,
  dialogActionEvent,
  isChartPlotField,
  NATIVE_PRIMITIVE_TAGS,
  validateUiSpec,
} from '@kimen/catalog';
import { emissionBlocks, promptBlockExample } from './blocks.js';
import type { Derivation, ResolvedEntry } from './issues.js';
import { invalidOption, isNarrowed, resolveEntries, success, versionStamp } from './issues.js';
import type { DerivationOptions } from './schema.js';

/** The declared range of a bounded number as the prompt states it (S17). */
function rangeText(constraint: CatalogPropConstraint): string {
  const { minimum, maximum } = constraint;
  if (minimum !== undefined && maximum !== undefined) {
    return `, ${String(minimum)} to ${String(maximum)}`;
  }
  if (minimum !== undefined) {
    return `, at least ${String(minimum)}`;
  }
  return maximum === undefined ? '' : `, at most ${String(maximum)}`;
}

// Usage paragraphs come from the component contract. Keep those and any
// preceding operational rules while omitting plain property descriptions.
const RULE_PROSE =
  /\b(?:always|must|never|requires?|only|forbids?|do not|should|choose|keep|avoid|supply|provide|match|belongs|invalid|rejected|when|if)\b/iu;

function compactPropDescription(description: string): string {
  const usage = /\nWhen (?:NOT )?to use:/u.exec(description);
  if (RULE_PROSE.test(description.slice(0, usage?.index))) return description;
  return (
    /(?:(?<=^|\.\s)(?:Set|Pass|Pair|Use|Include|Omit|Place|Add|Remove|Give|Declare)\b|(?<=\n)When (?:NOT )?to use:).*/su.exec(
      description,
    )?.[0] ?? ''
  );
}

function propLine(
  name: string,
  constraint: CatalogPropConstraint,
  compact: boolean,
  quoteValues: boolean,
  description: string,
  restricted: boolean,
): string {
  const kind =
    constraint.structured ??
    (constraint.type === 'enum'
      ? `enum: ${(constraint.values ?? []).map((value) => (quoteValues ? JSON.stringify(value) : `"${value}"`)).join(' | ')}`
      : `${constraint.type}${rangeText(constraint)}`);
  const url =
    constraint.format === 'url' ? ', URL' : constraint.format === 'idref' ? ', node id' : '';
  const emptiable = constraint.allowEmpty === true ? ', may be empty' : '';
  const required = constraint.required === true ? `, required${emptiable}` : '';
  const prose = compact ? compactPropDescription(description) : description;
  const fallback =
    restricted || constraint.default === undefined
      ? ''
      : ` (default: ${JSON.stringify(constraint.default)})`;
  return `  - \`${name}\` (${kind}${url}${required})${prose === '' ? '' : ` — ${prose}`}${fallback}`;
}

/** A value that satisfies a prop constraint, for the embedded example. */
function exampleValue(constraint: CatalogPropConstraint): boolean | number | string {
  switch (constraint.structured) {
    case 'chart-data':
      return '{"rows":[{"category":"A","value":12}]}';
    case 'chart-channel':
    case 'chart-category':
    case 'chart-position':
    case 'chart-period':
      return 'a structured chart position channel';
    case 'chart-scale-measure':
    case 'chart-measure':
    case 'chart-quantity':
      return '{"field":"value","type":"quantitative"}';
    case 'chart-color':
    case 'chart-field':
      return '{"field":"category"}';
    case 'chart-statuses':
      return '{"ok":{"label":"Operational","tone":"success"}}';
    case 'meter-thresholds':
      return '[{"at":90,"tone":"warning","status":"Near limit"}]';
    case 'chart-axes':
      return '["Speed","Quality","Cost","Coverage","Reliability"]';
    case 'chart-domain':
      return '[0,100]';
    case 'chart-line':
      return '{"field":"average","label":"Moving average"}';
    case 'chart-markers':
      return '[{"label":"Median","value":50}]';
    case 'chart-nodes':
      return '[{"id":"a","label":"Intake","column":0},{"id":"b","label":"Resolved","column":1}]';
    case 'chart-links':
      return '[{"source":"a","target":"b","value":12}]';
    case 'sparkline-values':
      return '1,2,3';
  }
  switch (constraint.type) {
    case 'boolean':
      return true;
    case 'number':
    case 'number-or-string':
      return Math.min(
        constraint.maximum ?? Number.POSITIVE_INFINITY,
        Math.max(constraint.minimum ?? Number.NEGATIVE_INFINITY, 1),
      );
    case 'enum':
      return constraint.values?.[0] ?? '';
    default:
      return constraint.format === 'url' ? 'https://example.com/example' : 'Example';
  }
}

interface PropGuidance {
  readonly prose?: (entry: CatalogEntry, closedTree: boolean) => CatalogEntry;
  readonly collectionFields?: (entries: readonly ResolvedEntry[]) => string;
  readonly boundActions?: (entries: readonly ResolvedEntry[]) => readonly string[];
}

// Where an action name alone fires (spec 154): three components pick the
// event from their own state, others declare it or have just one.
const removalEvent = ', ki-remove for removable input,';
const removableInstruction = 'set "removable" to true on input chips';
const chipEvents = (input: boolean) =>
  `an action name fires on ki-change for filter${input ? removalEvent : ''} and ki-activate for assist, based on the chip or parent group type`;

function modeEvent(tag: string, filtered: boolean): string | undefined {
  if (tag === 'ki-dialog') {
    const label = filtered ? 'there is a non-blank `confirm-label`' : '"confirm-label" is set';
    return `an action name fires on ki-confirm when ${label} and on ki-close otherwise`;
  }
  if (tag === 'ki-prompt-input')
    return 'an action name fires on ki-submit while idle and on ki-stop while streaming, and its data includes status and draft value; local files stay on the DOM event';
}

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

function componentBlock(
  [tag, entry]: ResolvedEntry,
  compact: boolean,
  quoteValues: boolean,
  filter: PropGuidance | undefined,
  closedTree: boolean,
  filtered: boolean,
  inputChip: boolean,
): readonly string[] {
  // The root has no approval data. Only the opt-in formatter can supply prose here.
  const prose = filtered ? filter?.prose?.(entry, closedTree) : entry;
  const lines: string[] = [`### <${tag}>`];
  const { description = '', whenToUse = '', whenNotToUse = '' } = prose ?? {};
  if (!filtered || description) lines.push(description);
  if (!filtered || whenToUse) lines.push(`- Use when: ${whenToUse}`);
  if (!filtered || whenNotToUse) lines.push(`- Avoid when: ${whenNotToUse}`);
  if (NATIVE_PRIMITIVE_TAGS.includes(tag)) {
    lines.push('- Native HTML element: it never binds an action.');
  }
  const plots = filtered && tag === 'ki-chart' ? chartPlotContracts(entry.props) : undefined;
  const propEntries = Object.entries(entry.props);
  if (plots) lines.push(...plotLines(plots, entry.props));
  if (propEntries.length > 0) {
    lines.push('- Props:');
    for (const [name, constraint] of propEntries) {
      if (plots && isChartPlotField(name)) {
        const description = prose?.props[name]?.description;
        if (description) lines.push(`  - \`${name}\` — ${description}`);
        continue;
      }
      const offered =
        plots && name === 'type'
          ? { ...constraint, values: plots.map(([type]) => type) }
          : constraint;
      lines.push(
        propLine(
          name,
          offered,
          compact && !filtered && tag.startsWith('ki-'),
          quoteValues,
          prose?.props[name]?.description ?? '',
          filtered,
        ),
      );
    }
  }
  const slotNames = Object.keys(entry.slots);
  if (slotNames.length > 0) {
    lines.push('- Slots:');
    for (const name of slotNames) {
      lines.push(`  - \`${name === '' ? '"" (default)' : name}\` — ${prose?.slots[name] ?? ''}`);
    }
  }
  const eventNames = Object.keys(entry.events);
  if (eventNames.length > 0) {
    const declared = entry.activationEvent;
    const dialog =
      filtered && declared === undefined ? dialogActionEvent(tag, eventNames) : undefined;
    const activation = declared ?? dialog ?? (eventNames.length === 1 ? eventNames[0] : undefined);
    const mode = !filtered || (dialog && Object.hasOwn(entry.props, 'confirm-label'));
    const named =
      (tag === 'ki-chip' ? chipEvents(inputChip) : mode ? modeEvent(tag, filtered) : undefined) ??
      (activation === undefined
        ? 'an action name alone is rejected, so map each event that should act'
        : `an action name fires on \`${activation}\``);
    lines.push(
      `- Events (${named}; {"<event>": "<action>"} fires each listed event's own action):`,
    );
    for (const name of eventNames) {
      lines.push(`  - \`${name}\` — ${prose?.events[name] ?? ''}`);
    }
  }
  return lines;
}

/**
 * One entry as an example node: every required prop, its first enum prop at
 * its first value and, when it declares a default slot, one text child.
 */
function exampleNode([tag, entry]: ResolvedEntry): UiSpecNode {
  const node: {
    component: string;
    props?: Record<string, boolean | number | string>;
    slots?: Record<string, readonly (UiSpecNode | string)[]>;
  } = { component: tag };
  const props: Record<string, boolean | number | string> = {};
  let enumShown = false;
  for (const [name, constraint] of Object.entries(entry.props)) {
    const showEnum =
      !enumShown && constraint.type === 'enum' && constraint.values?.[0] !== undefined;
    if (constraint.required === true || showEnum) {
      props[name] = exampleValue(constraint);
      enumShown ||= constraint.type === 'enum';
    }
  }
  if (Object.keys(props).length > 0) {
    node.props = props;
  }
  if (Object.hasOwn(entry.slots, '')) {
    node.slots = { '': ['Example content'] };
  }
  return node;
}

/**
 * The deterministic example spec: the first entry, in sorted order, whose
 * example node validates on its own against the catalog in use (S8), so the
 * example can never drift from the boundary. Structural elements such as list or table parts may
 * require another selected component. Such a subset only gets an example
 * if one of its nodes validates on its own.
 */
function exampleSpec(
  catalog: Catalog,
  entries: readonly ResolvedEntry[],
  closedTree: boolean,
): { readonly root: UiSpecNode; readonly version: 1 } | undefined {
  for (const resolved of entries) {
    const spec = { root: exampleNode(resolved), version: 1 } as const;
    if (validateUiSpec(spec, { catalog, closedTree }).ok) {
      return spec;
    }
  }
  return undefined;
}

/**
 * Derives the model-facing prompt for a catalog (S7, S8, S10, S11):
 * format rules, per-component guidance verbatim, and a validated example.
 * Fail-closed on version skew and bad subsets, like every derivation.
 */
export function catalogPrompt(
  catalog: Catalog,
  options: DerivationOptions = {},
): Derivation<string> {
  return formatCatalogPrompt(catalog, options);
}

export function formatCatalogPrompt(
  catalog: Catalog,
  options: DerivationOptions,
  filter?: PropGuidance,
): Derivation<string> {
  const compact = options.verbosity === 'compact';
  const closedTree = options.closedTree === true;
  if (options.verbosity !== undefined && !compact) {
    return invalidOption('options.verbosity', 'verbosity must be compact when provided');
  }
  const resolved = resolveEntries(catalog, options);
  if (!resolved.ok) return resolved;
  const entries = resolved.artifact;
  const filtered = entries.map((entry) => closedTree || isNarrowed(entry));
  const restricted = filtered.includes(true);
  const chip = entries.find(([tag]) => tag === 'ki-chip')?.[1];
  const inputChip =
    Object.hasOwn(chip?.props ?? {}, 'removable') &&
    entries.some(
      ([tag, { props }]) =>
        (tag === 'ki-chip' || tag === 'ki-chip-group') && props['type']?.values?.includes('input'),
    );
  const fields =
    filter?.collectionFields?.(resolved.artifact) ??
    (restricted ? '' : '"checked", "selected" or "value"');
  const lines: string[] = [
    '# Kimen UI-spec emission guide',
    `Catalog: ${versionStamp(catalog)}.`,
    '',
    '## Format rules',
    '- Emit exactly ONE JSON document: {"version": 1, "actions": [...], "root": <node>} — no prose, no markdown fences around your final answer.',
    '- A <node> is {"id": "<id>", "component": "<tag>", "props": {...}, "action": "<name>" or {"<event>": "<name>"}, "collect": {"<name>": "<id>"}, "slots": {"<slot>": [<node or "text">, ...]}}; "id", "props", "action", "collect" and "slots" are optional.',
    '- "id" is a stable identity for a node the host may update later (a live surface addresses its operations by id): lowercase letters, digits, "-" and "_", starting with a letter or digit, at most 64 characters, unique within the document.',
    '- Only the components listed below exist. Only their listed props. Enum props allow only their listed values.',
    '- Props marked "required" MUST be present with a non-blank value unless marked "may be empty": a spec that omits one is rejected.',
    '- Props marked "URL" accept only http(s) URLs or relative references; every other scheme is rejected, and the host may accept only absolute URLs of the origins it allows.',
    '- Props marked "node id" name another node of the same spec: give that node an "id" and use the same value; any other value is rejected.',
    '- Every "action" you bind MUST appear in the top-level "actions" list; actions are named intents delivered to the host as data.',
    '- "action" is one action name, which fires on the event its component\'s "Events" line names (on click when the component lists no events), or an object mapping events listed under that component to action names, so each event reports its own action: {"ki-approve": "tool.approved", "ki-deny": "tool.denied"} on a confirmation. Only listed events may be keys, and the object names at least one.',
    ...(fields === ''
      ? []
      : [
          `- "collect" lets a node with an "action" carry the values of other fields, so a form needs one action on its button and none on its fields: each key names an entry of the action data, each value is the "id" of a node of the same spec whose component has a ${fields} prop. Each bound event fires only when every collected field is valid. At most ${String(COLLECT_MAX_ENTRIES)} entries, and a key may not be one of the node's own props.`,
        ]),
    '- Slot children are nodes or plain text strings — never HTML, never code, never URLs with schemes other than http(s).',
    '- Styling is not expressible in a spec; appearance belongs to the host theme.',
  ];
  if (compact) {
    if (filter?.boundActions) lines.push(...filter.boundActions(resolved.artifact));
    else if (!restricted) {
      lines.push(
        `- For bound actions, use type "button" on ki-button, omit "href-template" on ki-pagination, and ${removableInstruction}.`,
      );
    }
    if ((restricted || filter?.boundActions) && inputChip) {
      lines.push(`- For bound actions, ${removableInstruction}.`);
    }
  }
  if (closedTree) {
    lines.push('- Use literal component nodes and slot text.');
  }
  const blocks = closedTree ? [] : emissionBlocks(resolved.artifact, options.icons);
  if (blocks.length > 0) {
    lines.push(
      '',
      '## Blocks',
      'A block node has a "block" name and the fields in its contract. Give every live block a stable "id". Declare its actions in the document.',
    );
    for (const block of blocks) {
      lines.push(
        `### ${block.id}`,
        block.description,
        block.rules,
        '```json',
        promptBlockExample(block),
        '```',
      );
    }
  }
  lines.push('', '## Components');
  for (const [index, entry] of resolved.artifact.entries()) {
    lines.push(
      ...componentBlock(
        entry,
        compact,
        options.icons !== undefined,
        filter,
        closedTree,
        filtered[index] === true,
        inputChip,
      ),
      '',
    );
  }
  const example = exampleSpec(catalog, resolved.artifact, closedTree);
  if (example !== undefined) {
    lines.push('## Example (valid)');
    lines.push('```json');
    lines.push(JSON.stringify(example, null, 2));
    lines.push('```');
    lines.push('The example validates against this catalog; imitate its structure.');
  }
  return success(lines.join('\n'));
}
