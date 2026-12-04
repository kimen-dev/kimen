/** Platform-neutral preparation for complete specs and streams (spec 028). */
import type { ActionData } from './action-detail.js';
import { DEFAULT_ACTION_BURST, DEFAULT_ACTION_REFILL_MS } from './action-budget.js';
import { DIALOG_TAG } from './dialog-policy.js';
import { catalogStructure } from './generated/catalog-structure.js';
import { type PropNameViolation, propNameViolation } from './prop-names.js';
import { compatibleRange, isCompatibleSchemaVersion } from './schema-version.js';
import { renderableTagViolation } from './tag-grammar.js';
import { utf8Bytes } from './utf8.js';
import type { Catalog, CatalogEntry, UiSpec, UiSpecNode, ValidationContext } from './validate.js';
import { ownEntry, toPlainData, validatePlainData } from './validate.js';

const builtInCatalog: Catalog = catalogStructure;

// The elements package's per-icon modules populate this realm-local map.
// Using the shared key lets the catalog check availability without relying
// on a component bundle or importing glyphs on the host's behalf.
const iconRegistryKey = Symbol.for('kimen.icon-registry.v1');
// The glyph names a spec may use, when the surface declares them (spec 069
// S14). Components import glyphs to draw themselves, and those register in
// the same realm; registration alone would offer them to every spec. The
// stock MCP Apps document and the bundled server declare the same selection.
const specIconsKey = Symbol.for('kimen.spec-icons.v1');
const realm = globalThis as typeof globalThis & {
  [iconRegistryKey]?: ReadonlyMap<string, string>;
  [specIconsKey]?: ReadonlySet<string>;
};

/**
 * Declares the glyph names a spec may use in this realm: `ki-icon`'s `name`
 * and every component's `icon-name`. Each name must also be imported
 * (`@kimen/elements/icons/<name>`) to draw. Once declared, every other name
 * is refused with `unavailable-icon`, including the glyphs components import
 * for their own controls. Without a declaration, an imported glyph is
 * accepted. A later call replaces the selection.
 */
export function selectSpecIcons(names: Iterable<string>): void {
  Object.defineProperty(globalThis, specIconsKey, { configurable: true, value: new Set(names) });
}

/** One scalar prop value of the neutral format. */
type Scalar = boolean | number | string;

/**
 * A machine-readable rejection record (FR-007): the node path, the violated
 * rule and the offending value. Pure data — safe to display anywhere because
 * a host renders it as text, never markup (S16).
 */
export interface RenderDiagnostic {
  readonly path: string;
  readonly rule: string;
  readonly message: string;
  readonly value?: string | undefined;
}

export interface RenderResult {
  readonly ok: boolean;
  readonly diagnostics: readonly RenderDiagnostic[];
}

/** The data-only payload delivered on the renderer's single action channel. */
export interface ActionEvent {
  readonly action: string;
  /** The bound node's stable id, when it has one (spec 153 FR-006). */
  readonly id?: string | undefined;
  readonly path: string;
  readonly data: ActionData;
  /** Event fields approved by the catalog, before any collected form data. */
  readonly detail?: ActionData;
}

/**
 * Declared render budgets (FR-006): nesting depth, node count and payload
 * size. A spec exactly at a budget passes (S14); one beyond it is rejected
 * before any node attaches (S9). The defaults are safe; a host may lower or
 * raise them, and the renderer never renders past the ones in force.
 *
 * The action-rate budget (spec 162) bounds what a rendered surface sends:
 * at most `maxActionBurst` actions at once, then one more every
 * `actionRefillMs`. Beyond it an action is held, and each binding delivers
 * only its latest report.
 */
export interface RenderBudgets {
  readonly maxDepth: number;
  readonly maxNodes: number;
  readonly maxBytes: number;
  /** Actions a surface delivers at once before the refill interval applies (spec 162); default 10. */
  readonly maxActionBurst?: number;
  /** Milliseconds per further action once the burst is spent (spec 162); default 500. */
  readonly actionRefillMs?: number;
}

export const DEFAULT_RENDER_BUDGETS: RenderBudgets = {
  actionRefillMs: DEFAULT_ACTION_REFILL_MS,
  maxActionBurst: DEFAULT_ACTION_BURST,
  maxBytes: 262_144,
  maxDepth: 32,
  maxNodes: 512,
};

// Absolute anti-DoS ceiling for the purity-wall snapshot, always ≥ any host
// payload budget: the host's `maxBytes` is the EXACT at-budget-passes bound,
// checked over the serialized clone; this ceiling only stops the snapshot
// itself from unbounded work on a hostile input the host budget would reject.
export const ABSOLUTE_MAX_BYTES = 8 * 1_024 * 1_024;

/** Options that decide the guarded verdict on every platform. */
export interface PreflightOptions {
  readonly resolveSource?: ValidationContext['resolveSource'];
  /** Require authored IDs on block inputs destined for a live surface. */
  readonly requireBlockIds?: boolean;
  readonly budgets?: Partial<RenderBudgets>;
  /**
   * The catalog schema version the spec was authored against. When present
   * and unsupported the render is rejected fail-closed (FR-012, S13); when
   * absent the render proceeds under the renderer's own catalog.
   */
  readonly catalogSchemaVersion?: string;
  /**
   * The catalog to validate and render against (spec 032): a value from
   * `createCatalog`, or absent for the built-in generated catalog — the
   * default path, byte-for-byte the pre-032 behavior. Membership, prop
   * constraints, `type`-prop pinning and the version-skew gate all read
   * this catalog in use; it is never half-applied (032 FR-011).
   */
  readonly catalog?: Catalog;
  /** Reject blocks and native primitives before rendering (spec 301). */
  readonly closedTree?: boolean;
  /**
   * The allowed origins of URL props (FR-004, S23) and Markdown destinations.
   * Absent, URLs are held to the scheme allowlist alone. Present — even empty —
   * each URL must be an absolute http(s) URL whose origin is listed
   * exactly as `URL.origin` prints it (`https://cdn.example.com`); relative
   * references are rejected, and an entry in any other form matches nothing.
   */
  readonly allowedUrlOrigins?: readonly string[];
  /** Require inline cues when transcripts cannot fetch their source. */
  readonly inlineTranscriptsOnly?: boolean;
}

// The fixed reason of each renderer prop-name rejection: never derived from
// spec data, so the diagnostic stays inert.
const PROP_NAME_REASONS: Readonly<Record<PropNameViolation, string>> = {
  'event-handler': 'uses a forbidden event-handler attribute name',
  malformed: 'is not a valid attribute name',
  reserved: 'uses a reserved attribute name that spec data never writes',
};

export interface GuardState {
  nodes: number;
  readonly diagnostics: RenderDiagnostic[];
  readonly budgets: RenderBudgets;
  readonly components: Readonly<Record<string, CatalogEntry>>;
}

/**
 * The platform activation event of a bound node whose catalog entry declares
 * no event of its own (buttons, cards): the click a pointer, Enter or Space
 * produces on an activatable element.
 */
export const DEFAULT_ACTIVATION_EVENT = 'click';

/**
 * The declared events of a catalog entry, in the entry's (sorted) order. A
 * bound node activates through a declared event or falls back to a platform
 * click. Multiple events need an explicit activation or a source-owned mode
 * discriminator on a validated prop (S19).
 */
export function declaredEvents(entry: CatalogEntry | undefined): readonly string[] {
  return Object.keys(entry?.events ?? {});
}

export const PROMPT_INPUT_ACTIVATIONS = ['ki-submit', 'ki-stop'] as const;

export function promptInputActivations(tag: string, events: readonly string[]): boolean {
  return (
    tag === 'ki-prompt-input' &&
    events.length === PROMPT_INPUT_ACTIVATIONS.length &&
    PROMPT_INPUT_ACTIVATIONS.every((event) => events.includes(event))
  );
}

/** These buttons use their declared change only when the spec enables toggle mode. */
export function hasToggleActivation(entry: CatalogEntry | undefined): boolean {
  return (
    (entry?.tag === 'ki-button' || entry?.tag === 'ki-icon-button') &&
    Object.hasOwn(entry.events, 'ki-change')
  );
}

export const CHIP_ACTIVATIONS = ['ki-change', 'ki-remove', 'ki-activate'] as const;

export function chipActivations(tag: string, events: readonly string[]): boolean {
  return (
    tag === 'ki-chip' &&
    events.length === CHIP_ACTIVATIONS.length &&
    CHIP_ACTIVATIONS.every((event) => events.includes(event))
  );
}

export function chipActivationFor(type: unknown, removable: unknown): string | undefined {
  switch (type) {
    case 'assist':
      return 'ki-activate';
    case 'input':
      return removable === true ? 'ki-remove' : undefined;
    default:
      return 'ki-change';
  }
}

export const DIALOG_ACTIVATIONS = ['ki-close', 'ki-confirm'] as const;

/** The close event used by the dialog's named action without a confirm label. */
export function dialogActionEvent(tag: string, events: readonly string[]): 'ki-close' | undefined {
  return tag === DIALOG_TAG &&
    events.length === DIALOG_ACTIVATIONS.length &&
    DIALOG_ACTIVATIONS.every((event) => events.includes(event))
    ? DIALOG_ACTIVATIONS[0]
    : undefined;
}

export function dialogActivation(
  props: Readonly<Record<string, Scalar>>,
): 'ki-close' | 'ki-confirm' {
  const label = props['confirm-label'];
  return DIALOG_ACTIVATIONS[typeof label === 'string' && label.trim() !== '' ? 1 : 0];
}

function diagnostic(
  rule: string,
  path: string,
  message: string,
  value: string | undefined,
): RenderDiagnostic {
  return { message, path, rule, value };
}

/**
 * Renderer-native activation guard of a binding by name (FR-003, S19): it
 * needs one event in the node's current mode. Chip type, composer status and
 * a dialog confirm label select that event; other multi-event entries must
 * declare their activation event, or the spec binds them per event.
 */
function guardNamedActivation(
  node: UiSpecNode,
  action: string,
  path: string,
  state: GuardState,
  parent: UiSpecNode | undefined,
): void {
  const entry = ownEntry(state.components, node.component);
  const events = declaredEvents(entry);
  const activation = entry?.activationEvent;
  if (activation !== undefined) {
    if (!events.includes(activation)) {
      state.diagnostics.push(
        diagnostic(
          'invalid-activation-event',
          path,
          `${node.component} activationEvent must name a declared event`,
          action,
        ),
      );
    }
  } else if (chipActivations(node.component, events)) {
    const kind =
      node.props?.['type'] ??
      (parent?.component === 'ki-chip-group' ? parent.props?.['type'] : undefined);
    if (kind === 'input' && node.props?.['removable'] !== true) {
      state.diagnostics.push(
        diagnostic(
          'ambiguous-activation-event',
          path,
          'an input chip needs removable: true to bind a removal action',
          action,
        ),
      );
    }
  } else if (
    events.length > 1 &&
    !promptInputActivations(node.component, events) &&
    !dialogActionEvent(node.component, events)
  ) {
    state.diagnostics.push(
      diagnostic(
        'ambiguous-activation-event',
        path,
        `${node.component} declares more than one event (${events.join(', ')}); a binding by name needs exactly one activation event, so bind an action per event instead, such as {"${events[0] ?? ''}": "<action>"}`,
        action,
      ),
    );
  }
}

/**
 * Renderer-native guards over the already-catalog-validated tree (plain,
 * safe data): node-count and depth budgets, the tag grammar, the activation
 * event, icon availability and the prop-name guards. Catalog membership,
 * prop types and limits, URL policy, actions and slots were enforced upstream.
 */
export function guardNode(
  node: UiSpecNode,
  path: string,
  depth: number,
  state: GuardState,
  parent?: UiSpecNode,
): void {
  state.nodes += 1;
  if (depth > state.budgets.maxDepth) {
    state.diagnostics.push(
      diagnostic(
        'depth-budget',
        path,
        `spec nesting depth exceeds the ${String(state.budgets.maxDepth)}-level budget`,
        String(depth),
      ),
    );
    return;
  }
  if (state.nodes > state.budgets.maxNodes) {
    state.diagnostics.push(
      diagnostic(
        'node-count-budget',
        path,
        `spec node count exceeds the ${String(state.budgets.maxNodes)}-node budget`,
        String(state.nodes),
      ),
    );
    return;
  }
  // Renderer-native tag guard (032 FR-013/S17, defence in depth): `Catalog`
  // is structural, so a hand-built value that never crossed createCatalog
  // could declare a native tag such as `script` or `iframe`, or a laxer
  // native primitive (037 S16). Re-apply the registration tag grammar — and,
  // for a native primitive, the canonical-definition check — before
  // buildNode ever calls createElement.
  const tagViolation = renderableTagViolation(
    node.component,
    ownEntry(state.components, node.component),
  );
  if (tagViolation !== null) {
    state.diagnostics.push(
      diagnostic(
        'invalid-tag',
        `${path}.component`,
        `component "${node.component}" ${tagViolation}`,
        node.component,
      ),
    );
  }
  // The props a spec names a glyph through: ki-icon's name, which it cannot
  // draw without, and any component's icon-name when it is set.
  const iconProp = node.component === 'ki-icon' ? 'name' : 'icon-name';
  const glyph = ownEntry(node.props, iconProp);
  if (
    (glyph !== undefined || iconProp === 'name') &&
    !(
      typeof glyph === 'string' &&
      realm[iconRegistryKey]?.has(glyph) === true &&
      realm[specIconsKey]?.has(glyph) !== false
    )
  ) {
    state.diagnostics.push(
      diagnostic(
        'unavailable-icon',
        `${path}.props.${iconProp}`,
        `${node.component} requires a ${iconProp} this surface offers`,
        typeof glyph === 'string' ? glyph : undefined,
      ),
    );
  }
  // A pagination that navigates natively binds nothing, in either form. A
  // binding per event names its events, each checked by validation (spec 154).
  const { action } = node;
  if (node.component === 'ki-pagination' && ownEntry(node.props, 'href-template') !== undefined) {
    if (action !== undefined) {
      state.diagnostics.push(
        diagnostic(
          'ambiguous-activation-event',
          `${path}.action`,
          'ki-pagination uses native navigation when href-template is supplied; omit the URL template to bind an action',
          typeof action === 'string' ? action : undefined,
        ),
      );
    }
  } else if (typeof action === 'string') {
    guardNamedActivation(node, action, `${path}.action`, state, parent);
  }
  for (const name of Object.keys(node.props ?? {})) {
    // Renderer-native name guard (defence in depth for hand-built catalogs that
    // never crossed createCatalog), the same grammar registration applies
    // (prop-names.ts): an on* name would compile into a live inline handler, a
    // reserved name (032 FR-015) is never written from spec data, and an
    // exotic name would throw InvalidCharacterError out of setAttribute.
    const violation = propNameViolation(name);
    if (violation !== null) {
      state.diagnostics.push(
        diagnostic(
          violation === 'malformed' ? 'malformed-prop-name' : 'forbidden-prop-name',
          `${path}.props.${name}`,
          `${node.component} prop "${name}" ${PROP_NAME_REASONS[violation]}`,
          name,
        ),
      );
    }
  }
  for (const [slotName, children] of Object.entries(node.slots ?? {})) {
    children.forEach((child, index) => {
      if (typeof child !== 'string') {
        guardNode(child, `${path}.slots.${slotName}[${String(index)}]`, depth + 1, state, node);
      }
    });
  }
}

/**
 * Exact serialized byte length of a plain-data clone (FR-006 payload size).
 * The clone carries no getters or `toJSON`, so `JSON.stringify` here invokes
 * no foreign code — the purity wall was crossed upstream.
 */
export function payloadBytes(data: unknown): number {
  return utf8Bytes(JSON.stringify(data));
}

function reject(diagnostics: readonly RenderDiagnostic[]): {
  readonly ok: false;
  readonly diagnostics: readonly RenderDiagnostic[];
} {
  return { diagnostics, ok: false };
}

function contextFor(options: PreflightOptions): ValidationContext & { readonly catalog: Catalog } {
  return {
    allowedUrlOrigins: options.allowedUrlOrigins,
    catalog: options.catalog ?? builtInCatalog,
    closedTree: options.closedTree,
    inlineTranscriptsOnly: options.inlineTranscriptsOnly,
    resolveSource: options.resolveSource,
  };
}

/**
 * The fail-closed version-skew diagnostic (FR-012/S13), or null when the
 * declared version is compatible with the catalog in use (035 FR-002: same
 * major, minor not newer).
 */
export function versionDiagnostic(
  declared: string | undefined,
  supported: string,
): RenderDiagnostic | null {
  if (declared === undefined || isCompatibleSchemaVersion(declared, supported)) {
    return null;
  }
  return {
    message: `spec declares catalog schema version "${declared}"; this renderer supports ${compatibleRange(supported)}`,
    path: 'spec.catalogSchemaVersion',
    rule: 'unsupported-version',
    value: declared,
  };
}

/**
 * The shared validation pipeline for one spec/node payload: purity wall →
 * catalog-schema-version gate → catalog validation (URL policy included) →
 * renderer guards (budgets, tag and prop-name guards). Returns the typed
 * spec only when every layer passes; otherwise fail-closed diagnostics and
 * no spec.
 */
/** Runs the platform-neutral guards and returns the expanded, validated tree. */
export function prepareUiSpec(
  input: unknown,
  options: PreflightOptions = {},
):
  | { readonly ok: true; readonly diagnostics: readonly []; readonly spec: UiSpec }
  | { readonly ok: false; readonly diagnostics: readonly RenderDiagnostic[] } {
  const budgets = { ...DEFAULT_RENDER_BUDGETS, ...options.budgets };
  const context = contextFor(options);
  const { catalog } = context;
  const { requireBlockIds } = options;
  const { data, issues } = toPlainData(input, ABSOLUTE_MAX_BYTES);
  if (issues.length > 0) {
    return reject(issues.map(toDiagnostic));
  }
  // The agent's own declaration (FR-012/S13) is authoritative; the option is
  // the host fallback. The neutral spec schema is strict, so a declared
  // version travels as a top-level field the renderer reads and strips off
  // the plain-data clone (safe — it is the renderer's own object) before
  // catalog validation would reject the extra key.
  let declaredVersion = options.catalogSchemaVersion;
  if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    const field = record['catalogSchemaVersion'];
    if (typeof field === 'string') {
      declaredVersion = field;
    }
    if ('catalogSchemaVersion' in record) {
      delete record['catalogSchemaVersion'];
    }
  }
  const skew = versionDiagnostic(declaredVersion, catalog.catalogSchemaVersion);
  if (skew !== null) {
    return reject([skew]);
  }
  const bytes = payloadBytes(data);
  if (bytes > budgets.maxBytes) {
    return reject([
      {
        message: `spec payload of ${String(bytes)} bytes exceeds the ${String(budgets.maxBytes)}-byte budget`,
        path: 'spec',
        rule: 'size-budget',
        value: String(bytes),
      },
    ]);
  }
  const report = validatePlainData(data, context, undefined, {
    maxExpandedBytes: budgets.maxBytes,
    ...(requireBlockIds === undefined ? {} : { requireBlockIds }),
  });
  if (!report.ok || report.spec === undefined) return reject(report.issues.map(toDiagnostic));
  const state: GuardState = {
    budgets,
    components: catalog.components,
    diagnostics: [],
    nodes: 0,
  };
  guardNode(report.spec.root, 'root', 1, state);
  return state.diagnostics.length > 0
    ? reject(state.diagnostics)
    : { diagnostics: [], ok: true, spec: report.spec };
}

export function toDiagnostic(issue: {
  code: string;
  message: string;
  path: string;
  value?: string | undefined;
}): RenderDiagnostic {
  return diagnostic(issue.code, issue.path, issue.message, issue.value);
}

export interface StreamingRenderer {
  /**
   * Validates and, on success, attaches one top-level node subtree to the
   * surface (FR-008): a node attaches only after it fully validates; an
   * invalid node fails closed (its subtree never attaches, the failure is
   * reported) while previously validated content remains. Once the
   * accumulated payload trips a budget the stream halts and every further
   * push is rejected (S15).
   */
  push(node: unknown): RenderResult;
  /** Marks the stream complete; attached content is unaffected. */
  close(): void;
}

/**
 * A progressive renderer over a streamed spec (FR-008). The declared actions
 * and the catalog-schema-version gate are fixed at creation; each pushed
 * node is validated as a standalone subtree, and the FR-006 budgets bind the
 * ACCUMULATED stream state (attached node count and payload size), so a
 * stream that never closes still trips its budget and halts fail-closed.
 */
export function createPreparedStream(
  options: PreflightOptions & { readonly actions?: readonly string[] },
  attach: (node: UiSpecNode, path: string) => void,
  check?: (spec: UiSpec, path: string) => readonly RenderDiagnostic[],
): StreamingRenderer {
  const budgets: RenderBudgets = { ...DEFAULT_RENDER_BUDGETS, ...options.budgets };
  const context = contextFor(options);
  const { catalog } = context;
  const declaredActions = options.actions ?? [];
  let accumulatedBytes = 0;
  let accumulatedNodes = 0;
  // Attach order of the next chunk: each top-level chunk is addressed as
  // `stream[<n>]`, so action paths stay unique across pushes.
  let attachedChunks = 0;
  // The version-skew gate (FR-012/S13) applies to a stream up front: an
  // unsupported catalog schema version halts every push before any chunk
  // attaches, so future or laxer chunks can never render.
  let halted: RenderDiagnostic | null = versionDiagnostic(
    options.catalogSchemaVersion,
    catalog.catalogSchemaVersion,
  );

  function halt(diagnostics: readonly RenderDiagnostic[]): RenderResult {
    halted = diagnostics[0] ?? { message: 'invalid chunk', path: 'stream', rule: 'malformed-spec' };
    return reject(diagnostics);
  }

  function overBudget(bytes: number): RenderResult | undefined {
    if (!(bytes > budgets.maxBytes)) return undefined;
    return halt([
      {
        message: `accumulated stream payload exceeds the ${String(budgets.maxBytes)}-byte budget`,
        path: 'stream',
        rule: 'size-budget',
        value: String(bytes),
      },
    ]);
  }

  return {
    close(): void {
      halted = halted ?? { message: 'stream closed', path: 'stream', rule: 'closed' };
    },
    push(node: unknown): RenderResult {
      // Once halted for ANY reason — a prior invalid chunk (FR-008), a
      // tripped accumulated budget (S15), version skew, or close() — every
      // further push is rejected; an untrusted stream never mutates the
      // surface again after it has been rejected or completed.
      if (halted !== null) return reject([halted]);
      const { data, issues } = toPlainData(
        { actions: declaredActions, root: node, version: 1 },
        ABSOLUTE_MAX_BYTES,
      );
      if (issues.length > 0) return halt(issues.map(toDiagnostic));
      const chunkBytes = payloadBytes((data as { root: unknown }).root);
      const over = overBudget(accumulatedBytes + chunkBytes);
      if (over) return over;
      const report = validatePlainData(data, context, undefined, {
        blockPage: false,
        maxExpandedBytes: budgets.maxBytes,
      });
      if (!report.ok || report.spec === undefined) return halt(report.issues.map(toDiagnostic));
      const remainingNodeBudget: RenderBudgets = {
        ...budgets,
        maxNodes: budgets.maxNodes - accumulatedNodes,
      };
      const state: GuardState = {
        budgets: remainingNodeBudget,
        components: catalog.components,
        diagnostics: [],
        nodes: 0,
      };
      guardNode(report.spec.root, 'root', 1, state);
      if (state.diagnostics.length > 0) return halt(state.diagnostics);
      const chargedBytes = Math.max(chunkBytes, payloadBytes(report.spec.root));
      const excess = overBudget(accumulatedBytes + chargedBytes);
      if (excess) return excess;
      const path = `stream[${String(attachedChunks)}]`;
      const unavailable = check?.(report.spec, path);
      if (unavailable?.length) return halt(unavailable);
      accumulatedBytes += chargedBytes;
      accumulatedNodes += state.nodes;
      attachedChunks += 1;
      attach(report.spec.root, path);
      return { diagnostics: [], ok: true };
    },
  };
}
