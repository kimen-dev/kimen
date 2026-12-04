/**
 * The guarded renderer (spec 028, Art. VIII): untrusted UI specs reach the
 * DOM only through the neutral catalog. Components, props and actions outside
 * the catalog contract are rejected fail-closed with machine-readable
 * diagnostics; no code path executes from spec data; and declared budgets
 * bound every render, including the accumulated state of a stream.
 *
 * The renderer owns the SAFE-RENDER semantics over the neutral format of
 * spec 027 (budgets, inert attachment, streaming) and adds no schema of its
 * own: catalog membership, prop types and limits, the URL policy, declared
 * actions and the purity wall all come from `@kimen/catalog`'s validation
 * layer (Art. I, one source of truth). It is client-side (touches `document`);
 * SSR/DSD is a deferred bet.
 */
import { type ActionData, projectActionDetail, serializeFilterState } from './action-detail.js';
import {
  blockFocusAfterPaint,
  blockStateAfterPaint,
  wireBlockInteractions,
} from './blocks/interactions.js';
import { createFocusRepair } from './focus-repair.js';
import { installBlockStyles } from './blocks/styles.js';
import { type ActionGate, createActionGate } from './action-budget.js';
import { chartProperty, readChartProp } from './chart-props.js';
import {
  allocateDialogId,
  DIALOG_TAG,
  type DialogIdFor,
  isDialogCommand,
  isDialogInvoker,
  writeDialogId,
} from './dialog-commands.js';
import { catalogStructure } from './generated/catalog-structure.js';
import { MARKDOWN_ORIGINS_ATTRIBUTE, RICH_TEXT_ORIGINS_ATTRIBUTE } from './generated/url-scheme.js';
import { pinNative, writeNativeLayout } from './primitives.js';
import { sourceTags } from './source-reference.js';
import type {
  ActionBinding,
  Catalog,
  CatalogEntry,
  CatalogPropConstraint,
  UiSpec,
  UiSpecNode,
  ValidationContext,
} from './validate.js';
import { collectedValueProp, ariaProp, ownEntry } from './validate.js';

import {
  type ActionEvent,
  CHIP_ACTIVATIONS,
  chipActivations,
  createPreparedStream,
  DEFAULT_ACTIVATION_EVENT,
  DEFAULT_RENDER_BUDGETS,
  declaredEvents,
  DIALOG_ACTIVATIONS,
  chipActivationFor,
  dialogActivation,
  dialogActionEvent,
  hasToggleActivation,
  prepareUiSpec as prepare,
  PROMPT_INPUT_ACTIVATIONS,
  promptInputActivations,
  type RenderBudgets,
  type RenderDiagnostic,
  type RenderResult,
  type StreamingRenderer,
} from './prepare.js';

import { liveActionData, matchesConstraint } from './action-payload.js';

export {
  type ActionEvent,
  ABSOLUTE_MAX_BYTES,
  DEFAULT_RENDER_BUDGETS,
  dialogActionEvent,
  guardNode,
  type GuardState,
  payloadBytes,
  declaredEvents,
  type RenderBudgets,
  type RenderDiagnostic,
  type RenderResult,
  selectSpecIcons,
  type StreamingRenderer,
  toDiagnostic,
  versionDiagnostic,
} from './prepare.js';

const builtInCatalog: Catalog = catalogStructure;

export interface RenderOptions {
  /** Trusted synchronous lookup for named page-pattern datasets. */
  readonly resolveSource?: ValidationContext['resolveSource'];
  readonly surface: Element;
  readonly onAction?: (event: ActionEvent) => void;
  /**
   * Receives what goes wrong after the render: once, the first action the
   * action-rate budget holds (spec 162). A rejected render is reported in
   * its result, never here.
   */
  readonly onDiagnostic?: (diagnostic: RenderDiagnostic) => void;
  /**
   * Names the actions the host consumes itself and never sends on, such as
   * the A2UI adapter's write-backs to its own data model (spec 162 S9). Such
   * an action reaches `onAction` at once and spends nothing of the
   * action-rate budget. Decide by what the host bound, never by spec data
   * alone: a spec can choose any action name.
   */
  readonly isLocalAction?: (event: ActionEvent) => boolean;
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

type Scalar = boolean | number | string;

// Source references are local to one guarded render, even on a shared page.
// The elements package reads this mark before joining a citation to a URL.
const sourceScopeKey = Symbol.for('kimen.sources.render-scope.v1');

function isMultipleChoiceValue(element: Element, name: string): boolean {
  return (
    name === 'value' && element.localName === 'ki-combobox' && element.hasAttribute('multiple')
  );
}

/** Reads a catalog-declared value without letting non-scalar objects cross the guard. */
export function readLiveScalar(
  element: Element,
  name: string,
  constraint: CatalogPropConstraint,
): Scalar | undefined {
  const value: unknown = Reflect.get(element, name);
  if (constraint.type === 'string' && name === 'value' && element.localName === 'ki-filter-bar') {
    return serializeFilterState(value);
  }
  if (matchesConstraint(value, constraint)) return value;
  if (
    constraint.type === 'string' &&
    isMultipleChoiceValue(element, name) &&
    Array.isArray(value)
  ) {
    const choices: unknown[] = Array.from(value);
    if (choices.every((choice) => typeof choice === 'string')) return JSON.stringify(choices);
  }
  return undefined;
}

/** Match the combobox's multiple-value attribute semantics in live conflict checks. */
export function authoredLiveScalar(
  element: Element,
  name: string,
  value: Scalar | undefined,
): Scalar | undefined {
  if (typeof value !== 'string' || !isMultipleChoiceValue(element, name)) return value;
  if (value === '') return '[]';
  if (value.trimStart().startsWith('[')) {
    try {
      const choices: unknown = JSON.parse(value);
      if (Array.isArray(choices) && choices.every((choice) => typeof choice === 'string')) {
        return JSON.stringify([...new Set(choices)]);
      }
    } catch {
      // A bracket can also be part of a literal option value.
    }
  }
  return JSON.stringify([value]);
}

function liveData(
  element: Element,
  props: Readonly<Record<string, Scalar>>,
  entry: CatalogEntry | undefined,
  event: Event,
): Record<string, Scalar> {
  return liveActionData(
    props,
    entry,
    event,
    (name, constraint) => readLiveScalar(element, name, constraint),
    'value' in element,
  );
}

type ActionDispatch = (data: ActionData, detail?: ActionData) => void;

function detailDispatch(
  entry: CatalogEntry | undefined,
  event: Event,
  dispatch: ActionDispatch,
): boolean {
  if (entry?.actionDetails === undefined || !Object.hasOwn(entry.actionDetails, event.type)) {
    return false;
  }
  const detail = projectActionDetail(entry.actionDetails, event);
  if (detail !== null) dispatch(detail, detail);
  return true;
}

/**
 * Whether one collected field lets the action leave (spec 153 FR-003). A
 * field that answers `checkValidity()` decides; when invalid it fires
 * `invalid`, so the field shows its own message, and no browser bubble opens.
 * Otherwise the platform's `:invalid` state decides, so a control without
 * that method still blocks. A field barred from constraint validation, such
 * as a disabled one, is never invalid.
 */
function checksValid(element: Element): boolean {
  const check: unknown = Reflect.get(element, 'checkValidity');
  const checked: unknown =
    typeof check === 'function' ? Reflect.apply(check, element, []) : undefined;
  return typeof checked === 'boolean' ? checked : !element.matches(':invalid');
}

/**
 * Hands the focus to the first invalid field. A field that answers
 * `reportValidity()` is asked once more through it, so the browser's own
 * message bubble, which an engine shows for one field at a time, opens on
 * the field that has the focus.
 */
function reportAndFocus(element: Element): void {
  const report: unknown = Reflect.get(element, 'reportValidity');
  if (typeof report === 'function') Reflect.apply(report, element, []);
  if (!element.matches(':focus-within')) {
    const focus: unknown = Reflect.get(element, 'focus');
    if (typeof focus === 'function') Reflect.apply(focus, element, []);
  }
}

/** The element that comes first in document order, if any. */
function firstInDocument(elements: readonly Element[]): Element | undefined {
  let first: Element | undefined;
  for (const element of elements) {
    if (
      first === undefined ||
      (element.compareDocumentPosition(first) & element.DOCUMENT_POSITION_FOLLOWING) !== 0
    ) {
      first = element;
    }
  }
  return first;
}

/**
 * A bound node's dispatch extended with the fields it collects (spec 153
 * FR-003, FR-004). At the gesture every named field is resolved and asked
 * for validity, all of them so each invalid one shows its message; if any is
 * invalid nothing is dispatched and the first invalid field in document
 * order takes the focus and the browser's bubble. Otherwise each name
 * carries its field's live `checked`, `selected` or `value`, read as a
 * declared-event activation reads its own state, so only a value of the
 * declared type crosses the channel.
 * Without `collect`, the dispatch is returned unchanged.
 */
export function collectingDispatch(
  collect: Readonly<Record<string, string>> | undefined,
  fieldOf: (id: string) => Element | undefined,
  entries: Readonly<Record<string, CatalogEntry>>,
  dispatch: ActionDispatch,
): ActionDispatch {
  if (collect === undefined) {
    return dispatch;
  }
  const named = Object.entries(collect);
  return (data, detail) => {
    const fields = named.flatMap(([name, id]) => {
      const element = fieldOf(id);
      return element === undefined ? [] : [{ element, name }];
    });
    const invalid = [...new Set(fields.map(({ element }) => element))].filter(
      (element) => !checksValid(element),
    );
    const first = firstInDocument(invalid);
    if (first !== undefined) {
      reportAndFocus(first);
      return;
    }
    const collected: Record<string, ActionData[string]> = { ...data };
    for (const { element, name } of fields) {
      const entry = ownEntry(entries, element.localName);
      const prop = entry === undefined ? undefined : collectedValueProp(entry);
      const value =
        prop === undefined ? undefined : readLiveScalar(element, prop.name, prop.constraint);
      if (value !== undefined && (detail === undefined || !Object.hasOwn(detail, name))) {
        collected[name] = value;
      }
    }
    dispatch(collected, detail);
  };
}

/**
 * Interactions already owned by a bound node. Listeners run innermost-first
 * while an event bubbles, so the innermost bound node claims the event and
 * no enclosing bound node dispatches for the same activation (S4) — without
 * cancelling it or hiding it from the host page.
 */
const claimedEvents = new WeakSet<Event>();

function claim(event: Event): boolean {
  if (claimedEvents.has(event)) {
    return false;
  }
  claimedEvents.add(event);
  return true;
}

/**
 * Attaches one text child (FR-004): a text node in the default slot, or a
 * `<span slot>` holder carrying a text node in a named slot. Returns the DOM
 * node that represents the child, so the live surface (spec 035) can later
 * update or detach exactly that node.
 */
export function attachText(
  parent: Node,
  text: string,
  slotName: string,
  doc: Document,
  before: Node | null = null,
): Node {
  if (slotName === '') {
    return parent.insertBefore(doc.createTextNode(text), before);
  }
  // Slotted text needs an element to carry the slot assignment; the text
  // itself stays a text node (inert), never parsed as markup.
  const holder = doc.createElement('span');
  holder.setAttribute('slot', slotName);
  holder.appendChild(doc.createTextNode(text));
  return parent.insertBefore(holder, before);
}

/**
 * Writes one validated prop as an attribute. A neutral node id a prop names
 * (a dialog invoker's `commandfor`, or a prop the catalog in use marks
 * `format: "idref"`, spec 152) is written as the DOM id the renderer
 * allocated for that node, never as the spec's value, so it cannot resolve
 * to an element of the host page.
 */
export function writeProp(
  element: Element,
  component: string,
  name: string,
  value: Scalar | undefined,
  idFor?: DialogIdFor,
  entry?: CatalogEntry,
): void {
  const profile = chartProperty(component, name);
  if (profile !== undefined && ownEntry(entry?.props, name)?.structured === profile) {
    Reflect.set(
      element,
      name.replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase()),
      typeof value === 'string' ? readChartProp(value, profile) : undefined,
    );
    return;
  }
  let attributeValue = value;
  if (
    (name === 'commandfor' && isDialogInvoker(component)) ||
    ownEntry(entry?.props, name)?.format === 'idref'
  ) {
    attributeValue = typeof value === 'string' ? idFor?.(value) : undefined;
  }
  if (attributeValue === undefined) {
    element.removeAttribute(name);
  } else if (attributeValue === false) {
    // Preserve explicit false for default-on props and for ToolCall’s automatic disclosure.
    // Other boolean props continue to use presence semantics.
    if (
      ownEntry(entry?.props, name)?.default === true ||
      (component === 'ki-tool-call' && name === 'open')
    ) {
      element.setAttribute(name, 'false');
    } else {
      element.removeAttribute(name);
    }
  } else {
    element.setAttribute(name, attributeValue === true ? '' : String(attributeValue));
  }
}

/**
 * Creates the element of one validated, guarded node: a catalog component
 * or a native primitive (spec 037), the latter with what the renderer pins
 * on it (an image's referrer policy and container-fit sizing). Markdown
 * receives the host's scope before any source is attached.
 */
export function createNodeElement(
  doc: Document,
  component: string,
  allowedUrlOrigins: readonly string[] | undefined,
  sourceScope: symbol,
): Element {
  const element = doc.createElement(component);
  pinNative(element, component);
  if (sourceTags.has(component)) {
    Object.defineProperty(element, sourceScopeKey, { value: sourceScope });
  }
  if (component === 'ki-chart' && allowedUrlOrigins !== undefined) {
    Object.assign(element, {
      allowedUrlOrigins: Array.isArray(allowedUrlOrigins) ? Array.from(allowedUrlOrigins) : [],
    });
  }
  if (
    (component === 'ki-markdown' || component === 'ki-rich-text-editor') &&
    allowedUrlOrigins !== undefined
  ) {
    const origins = Array.isArray(allowedUrlOrigins) ? Array.from<unknown>(allowedUrlOrigins) : [];
    element.setAttribute(
      component === 'ki-markdown' ? MARKDOWN_ORIGINS_ATTRIBUTE : RICH_TEXT_ORIGINS_ATTRIBUTE,
      JSON.stringify(origins.every((origin) => typeof origin === 'string') ? origins : []),
    );
  }
  return element;
}

/**
 * Writes the validated props of a node: a native layout element's props are
 * layout written through the CSSOM (spec 037 D4), every other prop is an
 * attribute. Never a `style` or `class` attribute from spec data.
 */
export function writeProps(
  element: Element,
  component: string,
  props: Readonly<Record<string, Scalar>>,
  idFor: DialogIdFor,
  entry?: CatalogEntry,
): void {
  const layout = writeNativeLayout(element, component, props);
  for (const [name, value] of Object.entries(props)) {
    if (!layout || ariaProp(name) !== undefined) {
      writeProp(element, component, name, value, idFor, entry);
    }
  }
  if (layout) return;
  // A spec owns no form (spec 152 FR-007): a form-action type the spec left
  // unset is pinned to "button" on every node, bound to an action or not.
  pinButtonType(element, entry, props);
}

/**
 * The node ids a tree names as targets (spec 152): every dialog that has an
 * id, and every value of a dialog invoker's `commandfor` or of a prop the
 * catalog in use marks `format: "idref"`. Only these nodes receive a
 * renderer-allocated DOM id.
 */
function referenceTargets(
  root: UiSpecNode,
  entries: Readonly<Record<string, CatalogEntry>>,
): Set<string> {
  const targets = new Set<string>();
  const pending: UiSpecNode[] = [root];
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (node.component === DIALOG_TAG && node.id !== undefined) {
      targets.add(node.id);
    }
    const entry = ownEntry(entries, node.component);
    for (const [name, value] of Object.entries(node.props ?? {})) {
      if (
        typeof value === 'string' &&
        ((name === 'commandfor' && isDialogInvoker(node.component)) ||
          ownEntry(entry?.props, name)?.format === 'idref')
      ) {
        targets.add(value);
      }
    }
    for (const children of Object.values(node.slots ?? {})) {
      for (const child of children) {
        if (typeof child !== 'string') {
          pending.push(child);
        }
      }
    }
  }
  return targets;
}

/**
 * Declaratively neutralizes a form-submitting default when the catalog
 * types this component's `type` prop and the spec left it unset: pins it to
 * "button" so no native submit path runs, whether or not the node is bound.
 */
export function pinButtonType(
  element: Element,
  entry: CatalogEntry | undefined,
  props: Readonly<Record<string, Scalar>>,
): void {
  const typeConstraint = ownEntry(entry?.props, 'type');
  if (
    typeConstraint?.type === 'enum' &&
    typeConstraint.values?.includes('button') === true &&
    props['type'] === undefined
  ) {
    element.setAttribute('type', 'button');
  }
}

/**
 * Routes the activation event of a node bound by name (FR-003) to a
 * dispatch callback. `currentProps` is read at activation time, so a caller
 * whose props change after build (the live surface) reports the current
 * ones; `renderUiSpec` passes the props it built with. Without a dispatch
 * callback, a dialog invoker still claims its click so a validated local
 * command cannot activate an enclosing bound node.
 */
function wireActivation(
  element: Element,
  entry: CatalogEntry | undefined,
  currentProps: () => Readonly<Record<string, Scalar>>,
  dispatch: ActionDispatch | undefined,
): void {
  const invoker = isDialogInvoker(element.localName);
  const invokesDialog = (props: Readonly<Record<string, Scalar>>): boolean =>
    invoker && typeof props['commandfor'] === 'string' && isDialogCommand(props['command']);
  if (dispatch === undefined) {
    if (invoker) {
      element.addEventListener(DEFAULT_ACTIVATION_EVENT, (event) => {
        if (invokesDialog(currentProps())) {
          claim(event);
        }
      });
    }
    return;
  }
  const events = declaredEvents(entry);
  const declaredActivation = entry?.activationEvent;
  const variantActivation =
    declaredActivation === undefined && chipActivations(element.localName, events);
  const composerActivation =
    declaredActivation === undefined && promptInputActivations(element.localName, events);
  const hasDialogActivation =
    declaredActivation === undefined && dialogActionEvent(element.localName, events);
  const activation = declaredActivation ?? events[0] ?? DEFAULT_ACTIVATION_EVENT;
  const clickActivated =
    !variantActivation &&
    !composerActivation &&
    !hasDialogActivation &&
    activation === DEFAULT_ACTIVATION_EVENT;
  const toggleActivation = hasToggleActivation(entry);
  const hasOptInCardAction = entry?.tag === 'ki-card' && activation === 'ki-activate';
  const cardHasLink = (props: Readonly<Record<string, Scalar>>): boolean => {
    const href = props['href'];
    return typeof href === 'string' && href.trim() !== '';
  };

  element.addEventListener(DEFAULT_ACTIVATION_EVENT, (event: Event) => {
    // Declared-event controls claim their click so it cannot activate an
    // enclosing bound node. Their native interaction still runs.
    if (!claim(event) || (!clickActivated && !hasOptInCardAction && !toggleActivation)) return;
    const props = currentProps();
    // Passive cards retain legacy click bindings. Linked cards keep native
    // navigation, and interactive cards dispatch through ki-activate.
    if (hasOptInCardAction && (props['interactive'] === true || cardHasLink(props))) return;
    if (toggleActivation && props['toggle'] === true) return;
    // Validated local commands remain available alongside a declared action.
    if (!invokesDialog(props)) {
      event.preventDefault();
    }
    event.stopPropagation();
    if (!detailDispatch(entry, event, dispatch)) dispatch({ ...props });
  });

  if (clickActivated || toggleActivation) pinButtonType(element, entry, currentProps());
  if (clickActivated) return;

  // Accept only the component's own event for its current mode (S17–S19).
  // The control's default behavior remains intact, and actions carry its live state.
  const activationEvents = variantActivation
    ? CHIP_ACTIVATIONS
    : composerActivation
      ? PROMPT_INPUT_ACTIVATIONS
      : hasDialogActivation
        ? DIALOG_ACTIVATIONS
        : [activation];
  for (const name of activationEvents) {
    element.addEventListener(name, (event: Event) => {
      if (event.target !== element || !claim(event)) return;
      const props = currentProps();
      if (hasOptInCardAction && (props['interactive'] !== true || cardHasLink(props))) return;
      if (variantActivation) {
        const group = element.parentElement;
        const type =
          props['type'] ??
          (group?.localName === 'ki-chip-group' ? group.getAttribute('type') : null);
        if (chipActivationFor(type, props['removable']) !== name) return;
      }
      if (toggleActivation && props['toggle'] !== true) return;
      if (hasDialogActivation && dialogActivation(props) !== name) return;
      if (detailDispatch(entry, event, dispatch)) return;
      const data = liveData(element, props, entry, event);
      if (composerActivation) {
        const status: unknown = Reflect.get(element, 'status') ?? props['status'] ?? 'idle';
        const constraint = ownEntry(entry?.props, 'status');
        if (constraint === undefined || !matchesConstraint(status, constraint)) return;
        if (
          !(
            (status === 'idle' && name === 'ki-submit') ||
            (status === 'streaming' && name === 'ki-stop')
          )
        )
          return;
        data['status'] = status;
      }
      dispatch(data);
    });
  }
}

/**
 * Routes each event of a binding per event (spec 154 FR-003) to the dispatch
 * of its own action, with the data of a declared-event activation, whenever
 * the element itself reports it. None of the per-component rules of a
 * binding by name applies. A click on the element is claimed, so no
 * enclosing bound node fires for it, and never cancelled.
 */
function wireEventActions(
  element: Element,
  entry: CatalogEntry | undefined,
  currentProps: () => Readonly<Record<string, Scalar>>,
  bindings: Readonly<Record<string, string>>,
  dispatchOf: (action: string) => ActionDispatch,
): void {
  for (const [name, action] of Object.entries(bindings)) {
    const dispatch = dispatchOf(action);
    element.addEventListener(name, (event: Event) => {
      if (event.target !== element || !claim(event)) return;
      if (detailDispatch(entry, event, dispatch)) return;
      dispatch(liveData(element, currentProps(), entry, event));
    });
  }
  element.addEventListener(DEFAULT_ACTIVATION_EVENT, (event: Event) => {
    claim(event);
  });
}

/**
 * Wires a node's binding (FR-003): by name, the activation `wireActivation`
 * derives from the catalog entry; per event, each listed event (spec 154).
 * `dispatchOf` gives the dispatch of one action, or is undefined when there
 * is no action channel.
 */
export function wireAction(
  element: Element,
  entry: CatalogEntry | undefined,
  currentProps: () => Readonly<Record<string, Scalar>>,
  action: ActionBinding | undefined,
  dispatchOf: ((action: string) => ActionDispatch) | undefined,
): void {
  if (typeof action === 'object' && dispatchOf !== undefined) {
    wireEventActions(element, entry, currentProps, action, dispatchOf);
    return;
  }
  wireActivation(
    element,
    entry,
    currentProps,
    typeof action === 'string' && dispatchOf !== undefined ? dispatchOf(action) : undefined,
  );
}

/** What every node of one built tree shares. */
interface BuildScope {
  readonly doc: Document;
  readonly onAction: ((event: ActionEvent) => void) | undefined;
  /** The host-owned mount point: a held action is delivered only while its node is in it. */
  readonly surface: Element;
  /** The surface's action-rate budget (spec 162). */
  readonly gate: ActionGate;
  /** The actions the host consumes itself, which the budget never counts (spec 162 S9). */
  readonly isLocalAction: ((event: ActionEvent) => boolean) | undefined;
  readonly entries: Readonly<Record<string, CatalogEntry>>;
  readonly idFor: DialogIdFor;
  readonly allowedUrlOrigins: readonly string[] | undefined;
  readonly sourceScope: symbol;
  /** The tree's elements by node id, where a collect finds its fields (spec 153). */
  readonly nodes: Map<string, Element>;
}

/**
 * Builds one validated node into a detached element (FR-004). Props become
 * attributes, text children become inert text nodes, and a bound action
 * routes the node's selected activation (FR-003) to the renderer's single
 * channel. No spec string is ever evaluated.
 */
function buildNode(node: UiSpecNode, path: string, scope: BuildScope): Element {
  const { doc, entries, idFor, onAction } = scope;
  const element = createNodeElement(
    doc,
    node.component,
    scope.allowedUrlOrigins,
    scope.sourceScope,
  );
  if (node.id !== undefined) {
    scope.nodes.set(node.id, element);
  }
  const props = node.props ?? {};
  installBlockStyles(scope.surface, props);
  writeProps(element, node.component, props, idFor, ownEntry(entries, node.component));
  writeDialogId(element, node.id, idFor);
  wireBlockInteractions(element, node);
  const { id } = node;
  wireAction(
    element,
    ownEntry(entries, node.component),
    () => props,
    node.action,
    onAction === undefined
      ? undefined
      : (action) =>
          collectingDispatch(
            node.collect,
            (target) => scope.nodes.get(target),
            entries,
            (data, detail) => {
              const event = {
                action,
                data,
                ...(detail === undefined ? {} : { detail }),
                ...(id === undefined ? {} : { id }),
                path,
              };
              if (scope.isLocalAction?.(event) === true) {
                onAction(event);
                return;
              }
              scope.gate.offer({
                action,
                deliver: () => {
                  onAction(event);
                },
                element,
                path,
                present: () => element.isConnected && scope.surface.contains(element),
              });
            },
          ),
  );
  for (const [slotName, children] of Object.entries(node.slots ?? {})) {
    children.forEach((child, index) => {
      if (typeof child === 'string') {
        attachText(element, child, slotName, doc);
      } else {
        const childElement = buildNode(child, `${path}.slots.${slotName}[${String(index)}]`, scope);
        if (slotName !== '') {
          childElement.setAttribute('slot', slotName);
        }
        element.appendChild(childElement);
      }
    });
  }
  return element;
}

function ownerDocument(surface: Element): Document {
  // An element always carries its owner document (the client-side surface
  // the host mounts; SSR/DSD is a deferred bet).
  return surface.ownerDocument;
}

/** Allocates one DOM id per target node of a tree, and none for any other. */
function scopedDialogIds(surface: Element, targets: ReadonlySet<string>): DialogIdFor {
  const ids = new Map<string, string>();
  return (nodeId) => {
    if (!targets.has(nodeId)) {
      return undefined;
    }
    const id = ids.get(nodeId) ?? allocateDialogId(surface);
    ids.set(nodeId, id);
    return id;
  };
}

/** The render options that decide a verdict: everything but the surface and the action and diagnostic channels. */
export type PreflightOptions = Omit<
  RenderOptions,
  'isLocalAction' | 'onAction' | 'onDiagnostic' | 'surface'
> & {
  /** Require authored IDs on block inputs destined for a live surface. */
  readonly requireBlockIds?: boolean;
};

/**
 * The guarded renderer's verdict on an untrusted UI spec, without a DOM
 * (spec 038 FR-014): exactly the preparation `renderUiSpec` runs before its
 * first attach — purity wall, version gate, payload budget, catalog
 * validation, then the renderer-native depth, node-count, tag, activation,
 * icon availability and prop-name guards. Icon availability reflects the
 * glyphs imported in this realm and, once declared, the spec-facing
 * selection (`selectSpecIcons`). Nothing is rendered, and the input is
 * never mutated.
 */
/** Runs the renderer's guards and returns the expanded, validated tree for host integration. */
export function prepareUiSpec(
  input: unknown,
  options: PreflightOptions = {},
):
  | { readonly ok: true; readonly diagnostics: readonly []; readonly spec: UiSpec }
  | { readonly ok: false; readonly diagnostics: readonly RenderDiagnostic[] } {
  return prepare(input, options);
}

/** Reports the renderer's verdict without exposing its prepared tree. */
export function preflightUiSpec(input: unknown, options: PreflightOptions = {}): RenderResult {
  const { diagnostics, ok } = prepare(input, options);
  return { diagnostics, ok };
}

/**
 * Renders a complete untrusted UI spec into `surface`, fail-closed and
 * atomic (FR-007): full validation precedes the first attach, so a rejected
 * spec touches the surface not at all. On success the validated tree is
 * built into a fragment and REPLACES the surface's content in one operation,
 * so a re-render swaps the previous tree (and its action listeners) rather
 * than duplicating it; a rejected re-render leaves the previous content
 * intact.
 */
export function renderUiSpec(input: unknown, options: RenderOptions): RenderResult {
  const budgets: RenderBudgets = { ...DEFAULT_RENDER_BUDGETS, ...options.budgets };
  const catalog = options.catalog ?? builtInCatalog;
  const prepared = prepare(input, options);
  if (!prepared.ok) return prepared;
  const doc = ownerDocument(options.surface);
  const blockFocus = blockFocusAfterPaint(options.surface, options.surface);
  const restoreBlockState = blockStateAfterPaint(options.surface, options.surface);
  options.surface.replaceChildren(
    buildNode(prepared.spec.root, 'root', {
      allowedUrlOrigins: options.allowedUrlOrigins,
      doc,
      entries: catalog.components,
      idFor: scopedDialogIds(
        options.surface,
        referenceTargets(prepared.spec.root, catalog.components),
      ),
      gate: createActionGate(budgets, options.onDiagnostic),
      isLocalAction: options.isLocalAction,
      nodes: new Map(),
      onAction: options.onAction,
      sourceScope: Symbol(),
      surface: options.surface,
    }),
  );
  restoreBlockState();
  if (blockFocus !== undefined) createFocusRepair(doc).request(blockFocus);
  return { diagnostics: [], ok: true };
}

/**
 * Progressively attaches validated top-level subtrees. The shared stream owns
 * validation and accounting. Earlier chunks stay attached after rejection.
 */
export function createStreamingRenderer(
  options: RenderOptions & { readonly actions?: readonly string[] },
): StreamingRenderer {
  const budgets = { ...DEFAULT_RENDER_BUDGETS, ...options.budgets };
  const catalog = options.catalog ?? builtInCatalog;
  const doc = ownerDocument(options.surface);
  const sourceScope = Symbol();
  const gate = createActionGate(budgets, options.onDiagnostic);
  return createPreparedStream(options, (node, path) => {
    options.surface.appendChild(
      buildNode(node, path, {
        allowedUrlOrigins: options.allowedUrlOrigins,
        doc,
        entries: catalog.components,
        idFor: scopedDialogIds(options.surface, referenceTargets(node, catalog.components)),
        gate,
        isLocalAction: options.isLocalAction,
        nodes: new Map(),
        onAction: options.onAction,
        sourceScope,
        surface: options.surface,
      }),
    );
  });
}
