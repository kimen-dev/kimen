/**
 * Model-facing prompt derivation (spec 033, FR-001): judgment lives here —
 * usage guidance verbatim, composition rules, one example that validates
 * against the same catalog (S8) — while the JSON Schema carries shape
 * (research D3). Deterministic text (S11), version-stamped (S10).
 */
import type { Catalog, CatalogEntry, CatalogPropConstraint, UiSpecNode } from '@kimen/catalog';
import { COLLECT_MAX_ENTRIES, NATIVE_PRIMITIVE_TAGS, validateUiSpec } from '@kimen/catalog';
import { emissionBlocks, promptBlockExample } from './blocks.js';
import type { Derivation, ResolvedEntry } from './issues.js';
import { invalidOption, resolveEntries, success, versionStamp } from './issues.js';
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
  const prose = compact ? compactPropDescription(constraint.description) : constraint.description;
  const description = prose === '' ? '' : ` — ${prose}`;
  const fallback =
    constraint.default === undefined ? '' : ` (default: ${JSON.stringify(constraint.default)})`;
  return `  - \`${name}\` (${kind}${url}${required})${description}${fallback}`;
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

function propGuidance(entry: CatalogEntry, field: string, text: string): string {
  let prose = text;
  for (const binding of entry.propGuidance ?? []) {
    if (
      binding.field === field &&
      binding.props.some((name) => !Object.hasOwn(entry.props, name))
    ) {
      prose = prose.replaceAll(binding.text, '');
    }
  }
  return prose === text ? text : prose.trim();
}

// Catalog prose also serves people writing HTML. Omit those authoring
// recipes when the model's tree can contain only literal catalog nodes.
const NATIVE_AUTHORING =
  /<\/?[a-z][a-z0-9]*(?=[\s/>])|\b(?:native (?:HTML )?(?:anchor|element|heading|details|a\[href\])|native primitives|(?:direct|authored) anchors?|script-free (?:HTML|navigation)|static pages)\b/u;

function literalTreeGuidance(text: string): string {
  if (!NATIVE_AUTHORING.test(text)) return text;
  return (text.match(/\S[\s\S]*?(?:[.!?](?=\s|$)|$)/gu) ?? [])
    .filter((sentence) => !NATIVE_AUTHORING.test(sentence))
    .join(' ');
}

function componentBlock(
  tag: string,
  entry: CatalogEntry,
  compact: boolean,
  quoteValues: boolean,
  availableProps: boolean,
  closedTree: boolean,
): readonly string[] {
  const guidance = (field: string, text: string) => {
    const prose = availableProps ? propGuidance(entry, field, text) : text;
    return closedTree ? literalTreeGuidance(prose) : prose;
  };
  const filtered = availableProps || closedTree;
  const lines: string[] = [`### <${tag}>`];
  const description = guidance('description', entry.description);
  const whenToUse = guidance('whenToUse', entry.whenToUse);
  const whenNotToUse = guidance('whenNotToUse', entry.whenNotToUse);
  if (!filtered || description !== '') lines.push(description);
  if (!filtered || whenToUse !== '') lines.push(`- Use when: ${whenToUse}`);
  if (!filtered || whenNotToUse !== '') lines.push(`- Avoid when: ${whenNotToUse}`);
  if (NATIVE_PRIMITIVE_TAGS.includes(tag)) {
    lines.push('- Native HTML element: it never binds an action.');
  }
  const propEntries = Object.entries(entry.props);
  if (propEntries.length > 0) {
    lines.push('- Props:');
    for (const [name, constraint] of propEntries) {
      const description = guidance(`props.${name}`, constraint.description);
      lines.push(
        propLine(
          name,
          { ...constraint, description },
          compact && tag.startsWith('ki-'),
          quoteValues,
        ),
      );
    }
  }
  const slotNames = Object.keys(entry.slots);
  if (slotNames.length > 0) {
    lines.push('- Slots:');
    for (const name of slotNames) {
      lines.push(
        `  - \`${name === '' ? '"" (default)' : name}\` — ${guidance(`slots.${name}`, entry.slots[name] ?? '')}`,
      );
    }
  }
  const eventNames = Object.keys(entry.events);
  // Where an action name alone fires (spec 154): three components pick the
  // event from their own state, others declare it or have just one.
  const modeEvents: Readonly<Record<string, string>> = {
    'ki-chip':
      'an action name fires on ki-change for filter, ki-remove for removable input, and ki-activate for assist, based on the chip or parent group type',
    'ki-dialog':
      'an action name fires on ki-confirm when "confirm-label" is set and on ki-close otherwise',
    'ki-prompt-input':
      'an action name fires on ki-submit while idle and on ki-stop while streaming, and its data includes status and draft value; local files stay on the DOM event',
  };
  if (eventNames.length > 0) {
    const activation =
      entry.activationEvent ?? (eventNames.length === 1 ? eventNames[0] : undefined);
    const named =
      (availableProps && tag === 'ki-dialog' && !Object.hasOwn(entry.props, 'confirm-label')
        ? 'an action name fires on ki-close'
        : modeEvents[tag]) ??
      (activation === undefined
        ? 'an action name alone is rejected, so map each event that should act'
        : `an action name fires on \`${activation}\``);
    lines.push(
      `- Events (${named}; {"<event>": "<action>"} fires each listed event's own action):`,
    );
    for (const name of eventNames) {
      lines.push(`  - \`${name}\` — ${guidance(`events.${name}`, entry.events[name] ?? '')}`);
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
  const compact = options.verbosity === 'compact';
  const closedTree = options.closedTree === true;
  const availableProps = options.guidance === 'available-props';
  if (options.guidance !== undefined && !availableProps) {
    return invalidOption('options.guidance', 'guidance must be available-props when provided');
  }
  if (options.verbosity !== undefined && !compact) {
    return invalidOption('options.verbosity', 'verbosity must be compact when provided');
  }
  const resolved = resolveEntries(catalog, options);
  if (!resolved.ok) return resolved;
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
    `- "collect" lets a node with an "action" carry the values of other fields, so a form needs one action on its button and none on its fields: each key names an entry of the action data, each value is the "id" of a node of the same spec whose component has a "checked", "selected" or "value" prop. Each bound event fires only when every collected field is valid. At most ${String(COLLECT_MAX_ENTRIES)} entries, and a key may not be one of the node's own props.`,
    '- Slot children are nodes or plain text strings — never HTML, never code, never URLs with schemes other than http(s).',
    '- Styling is not expressible in a spec; appearance belongs to the host theme.',
  ];
  if (compact && !availableProps) {
    // Dialog pairing is already in the retained command/commandfor guidance.
    lines.push(
      '- For bound actions, use type "button" on ki-button, omit "href-template" on ki-pagination, and set "removable" to true on input chips.',
    );
  } else if (compact) {
    const entries = new Map(resolved.artifact);
    for (const [tag, prop, instruction] of [
      ['ki-button', 'type', 'use type "button" on ki-button'],
      ['ki-pagination', 'href-template', 'omit "href-template" on ki-pagination'],
      ['ki-chip', 'removable', 'set "removable" to true on input chips'],
    ] as const) {
      if (Object.hasOwn(entries.get(tag)?.props ?? {}, prop)) {
        lines.push(`- For bound actions, ${instruction}.`);
      }
    }
  }
  if (closedTree) {
    lines.push('- Use only literal component nodes from the list below and plain text in slots.');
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
  for (const [tag, entry] of resolved.artifact) {
    lines.push(
      ...componentBlock(
        tag,
        entry,
        compact,
        options.icons !== undefined,
        availableProps,
        closedTree,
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
