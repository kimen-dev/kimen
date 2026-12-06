/**
 * UI-spec validation at the GenUI boundary (spec 027, Art. VIII).
 *
 * A UI spec is data, never code: validation never executes, evaluates or
 * interprets spec content (FR-004). Specs composed only of cataloged
 * components with declared, well-typed props and declared actions are
 * accepted; everything else is rejected with issues naming the offending
 * component, prop, value or action and its location. The native primitives
 * (spec 037) are catalog entries like any other, plus a content model and
 * no actions.
 *
 * The URL policy is part of this boundary (FR-018): a URL-typed prop is held
 * to the scheme allowlist and, when the host declares them, to the allowed
 * origins — by the one implementation in `url-policy.ts`, which the guarded
 * renderer inherits by validating through this module (Art. I).
 *
 * What this boundary does NOT protect against (FR-015): markup inertness is
 * a render-path invariant owned by the guarded renderer (spec 028), and a
 * plain text prop has no meaning beyond its constraints here — `ki-qr`'s
 * `value` is encoded, never loaded. Catalog validation is a schema boundary, never
 * content sanitization; a host that renders outside the guarded renderer is
 * outside the guardrail.
 */
// zod/mini, as a module namespace: a bundler keeps only the parsers a
// namespace import reaches, while `import { z } from 'zod'` names an object
// that carries all of zod (every locale, the JSON Schema converters) into
// every host bundle. The same holds in live.ts and register.ts, and the host
// weight gate (scripts/host-weight.mjs) fails if either creeps back.
import * as z from 'zod/mini';

import type { ActionDetails } from './action-detail.js';
import { validDataTableProp } from './data-table-props.js';
import {
  acceptsChartProp,
  acceptsChartPlotProp,
  chartPlotContract,
  chartPlotProblem,
  isChartPlotField,
  type ChartPlotProfile,
  normalizeChartProps,
  readChartProp,
  type ChartPropKind,
} from './chart-props.js';
import { DIALOG_TAG, isDialogCommand, isDialogInvoker } from './dialog-policy.js';
import { catalogStructure } from './generated/catalog-structure.js';
import { isFile } from './generated/file-tree-input.js';
import { artifactPreviewUrl } from './generated/url-scheme.js';
import { expandBlocks } from './blocks/expand.js';
import { FORBIDDEN_KEYS, NODE_ID_GRAMMAR } from './identifiers.js';
import {
  belowCellViolation,
  contentModelViolation,
  isNativePrimitive,
  isTableCell,
  rootViolation,
  textViolation,
} from './primitive-policy.js';
import { sourceTags } from './source-reference.js';
import { validTimeSlots } from './time-slot-validation.js';
import { isUrlProp, urlViolation } from './url-policy.js';
import { checkWorkflow, checkWorkflowEdges } from './workflow.js';
import { utf8Bytes } from './utf8.js';
import { useClassicZodDefaults } from './zod-defaults.js';

/** Closed scene contract supplied by an opted-in catalog. */
export interface CatalogSceneConstraint {
  readonly schema: Readonly<Record<string, unknown>>;
  readonly issues: (value: string) => readonly {
    readonly code: string;
    readonly path: string;
    readonly message: string;
  }[];
}

/** One prop constraint, exactly as narrow as the manifest documents. */
export interface CatalogPropConstraint {
  readonly type: 'boolean' | 'enum' | 'number' | 'number-or-string' | 'string';
  /** Closed structured data carried as JSON in the internal prop transport. */
  readonly structured?: ChartPropKind;
  readonly scene?: CatalogSceneConstraint;
  /** Closed value set offered to authors (present exactly when `type` is `enum`). */
  readonly values?: readonly string[];
  /** Deprecated enum values accepted when validating existing specs. */
  readonly deprecatedValues?: readonly string[];
  /** Documented values of a deliberately open string union (agent guidance). */
  readonly documentedValues?: readonly string[];
  readonly default?: boolean | number | string;
  /**
   * The prop is required by the component contract: a node that omits it, or
   * sets a string to nothing but white space, is rejected with
   * `missing-required-prop`. Absent means optional.
   */
  readonly required?: boolean;
  /**
   * A required string prop may be EXACTLY empty (spec 037): `""` is a
   * deliberate value — `img`'s `alt` marks a decorative image — while white
   * space alone is still `missing-required-prop`. Valid only alongside
   * `required` on a `string` constraint. Absent means a blank value is
   * missing.
   */
  readonly allowEmpty?: boolean;
  /**
   * Inclusive lower bound of a `number` prop; a smaller value is rejected
   * with `prop-out-of-range`. Absent means unbounded below.
   */
  readonly minimum?: number;
  /**
   * Inclusive upper bound of a `number` prop; a larger value is rejected
   * with `prop-out-of-range`. Absent means unbounded above.
   */
  readonly maximum?: number;
  /**
   * `'url'` marks a `string` prop the browser may load or navigate to: its
   * value must pass the URL policy (`url-scheme`, and `url-origin` under
   * `allowedUrlOrigins`). `'idref'` marks a `string` prop that names another
   * element: its value must be the `id` of a node of the same spec or live
   * surface (`invalid-reference`), and renderers write it as the DOM id they
   * allocated for that node, never as a host page id (spec 152). `'text'`
   * marks a `string` prop that is never a URL, whatever its name (spec 154):
   * `ki-confirmation`'s `action` is a tool identifier. Absent means opaque
   * text, except under a URL attribute name (`href`, `src`, `action`, …),
   * which the URL policy holds as a URL.
   */
  readonly format?: 'idref' | 'text' | 'url';
  readonly description: string;
}

/** An exact sentence reviewed for use in a restricted prompt. */
export interface CatalogPropGuidance {
  /** A top-level guidance field, or `props.<name>`, `slots.<name>` or `events.<name>`. */
  readonly field: string;
  readonly text: string;
  /** Every prop the sentence needs. An empty array affirms independence from props. */
  readonly props: readonly string[];
  /** Affirms that the sentence works in a tree of literal components and slot text. */
  readonly closedSafe?: boolean | undefined;
  /** Eligible chart plots this sentence applies to. */
  readonly plots?: readonly string[] | undefined;
}

/** One published custom element's schema (tag, props, slots, guidance). */
export interface CatalogEntry {
  readonly tag: string;
  readonly description: string;
  readonly whenToUse: string;
  readonly whenNotToUse: string;
  readonly propGuidance?: readonly CatalogPropGuidance[];
  /** Original vocabulary for registered and Animation entries after the host narrows props. */
  readonly guidanceProps?: readonly string[];
  readonly props: Readonly<Record<string, CatalogPropConstraint>>;
  readonly slots: Readonly<Record<string, string>>;
  readonly events: Readonly<Record<string, string>>;
  /** Which declared event dispatches an action when the component has several events. */
  readonly activationEvent?: string;
  /** Bounded data fields that replace the prop-derived payload for the declared events. */
  readonly actionDetails?: ActionDetails;
}

/**
 * The immutable catalog value every boundary resolves (spec 032): the
 * built-in generated catalog satisfies it structurally, and
 * `createCatalog` produces deep-frozen instances of it. Validation and
 * rendering accept one explicitly; when absent they use the built-in
 * catalog, so the pre-032 behavior is the default path unchanged.
 */
export interface Catalog {
  /** The catalog document format version the catalog was built under. */
  readonly catalogSchemaVersion: string;
  /** One entry per component, keyed by tag (key ≡ `entry.tag`). */
  readonly components: Readonly<Record<string, CatalogEntry>>;
  /** Marks a host-selected prop, enum or plot vocabulary for opt-in emitters. */
  readonly restricted?: true;
  /** The elements version a generated catalog derives from; absent on standalone consumer catalogs. */
  readonly elementsVersion?: string | undefined;
}

export { FORBIDDEN_KEYS, NODE_ID_GRAMMAR };

// The built-in catalog the boundary checks against: the generated structure,
// whose annotation holds it to the Catalog value shape (and, through it, the
// published entry contract), so a generator regression fails the build. Its
// custom elements' guidance prose is blank: nothing here reads it
// (guidance.ts).
const builtInCatalog: Catalog = catalogStructure;

/**
 * What a bound node fires (spec 154): one declared action name, or a map from
 * declared event names to declared action names.
 */
export type ActionBinding = string | Readonly<Record<string, string>>;

/** A node of the neutral UI-spec tree: one cataloged component instance. */
export interface UiSpecNode {
  /**
   * Optional stable identity (spec 035, D2): matches `NODE_ID_GRAMMAR`, is
   * unique within its document (and within a live surface), and is the only
   * address a live-surface operation can target. A dialog invoker may also
   * reference it using `commandfor`. The logical id stays in the spec.
   */
  readonly id?: string | undefined;
  readonly component: string;
  readonly props?: Readonly<Record<string, boolean | number | string>> | undefined;
  /**
   * The node's binding (dispatch is 028's job): the name of one of the spec's
   * declared actions, fired on the event the catalog entry derives, or a map
   * from events the entry declares to the declared action each fires
   * (spec 154).
   */
  readonly action?: ActionBinding | undefined;
  /**
   * The other fields a bound node's action carries (spec 153): each key
   * names an entry of the action data, each value is the id of a node of the
   * same spec whose live value fills it at the gesture. Every named field is
   * asked for validity first; an invalid one stops the action.
   */
  readonly collect?: Readonly<Record<string, string>> | undefined;
  /** Children per slot name; `""` is the default slot. Strings are text. */
  readonly slots?: Readonly<Record<string, readonly (UiSpecNode | string)[]>> | undefined;
}

/** The neutral, protocol-free UI-spec document agents emit (data, not code). */
export interface UiSpec {
  readonly version: 1;
  /** Every action a binding may reference MUST be declared here (FR-005). */
  readonly actions?: readonly string[] | undefined;
  readonly root: UiSpecNode;
}

export interface ValidationIssue {
  readonly sceneCode?: string;
  readonly code:
    | 'invalid-scene'
    | 'action-not-allowed'
    | 'block-not-allowed'
    | 'collect-budget'
    | 'collect-key-conflict'
    | 'collect-no-value'
    | 'collect-unknown-node'
    | 'collect-without-action'
    | 'depth-budget'
    | 'duplicate-id'
    | 'forbidden-key'
    | 'invalid-child'
    | 'invalid-command'
    | 'invalid-command-target'
    | 'invalid-id'
    | 'invalid-prop-type'
    | 'invalid-reference'
    | 'malformed-spec'
    | 'missing-required-prop'
    | 'native-primitive-not-allowed'
    | 'prop-out-of-range'
    | 'size-budget'
    | 'undeclared-action'
    | 'undeclared-event'
    | 'unknown-component'
    | 'unknown-prop'
    | 'unknown-slot'
    | 'url-origin'
    | 'url-scheme';
  /** Location in the spec document, e.g. `root.slots.footer[0].props.tone`. */
  readonly path: string;
  readonly message: string;
  /** The offending value named by the issue (component, prop, key, action). */
  readonly value?: string | undefined;
}

export interface ValidationReport {
  readonly ok: boolean;
  readonly issues: readonly ValidationIssue[];
}

/**
 * The declared validation payload budget in UTF-8 bytes (FR-014): a spec
 * beyond it is rejected before deep traversal, so validation time and memory
 * stay bounded for standalone consumers. A byte budget bounds depth and node
 * count by construction; the finer render-time budgets (depth, node count,
 * accumulated stream) are the guarded renderer's contract (028 FR-006).
 */
export const VALIDATION_MAX_BYTES = 262_144;

/** The most fields one node may collect (spec 153 FR-002, `collect-budget`). */
export const COLLECT_MAX_ENTRIES = 32;

/**
 * The prop whose live value a collected field contributes (spec 153 FR-004):
 * the first of `checked`, `selected` and `value` its catalog entry declares.
 * A field whose entry declares none has nothing to collect.
 */
export function collectedValueProp(
  entry: CatalogEntry,
): { readonly name: string; readonly constraint: CatalogPropConstraint } | undefined {
  for (const name of ['checked', 'selected', 'value']) {
    const constraint = ownEntry(entry.props, name);
    if (constraint !== undefined) {
      return { constraint, name };
    }
  }
  return undefined;
}

/**
 * The declared validation depth budget (FR-014 hardening): a byte budget
 * bounds total node count but not call-stack depth — a few kilobytes of
 * `[[[[…` would otherwise turn every recursive layer (walk, schema parse)
 * into a stack overflow instead of a report. 256 levels is far beyond any
 * real UI composition.
 */
export const VALIDATION_MAX_DEPTH = 256;

interface Snapshot {
  readonly data: unknown;
  readonly issues: readonly ValidationIssue[];
}

/**
 * Labels naming the surface a purity-wall crossing reports (spec 032): UI
 * specs by default; catalog definitions cross the SAME wall under their own
 * name so one wall serves both boundaries (Art. I) without ambiguous
 * diagnostics.
 */
interface WallLabels {
  /** Root path segment and message subject (e.g. `spec`, `definition`). */
  readonly root: string;
  /** Human noun for the forbidden-key message (e.g. `a UI spec`). */
  readonly surface: string;
  /** Names of opaque data fields within top-level envelope messages. */
  readonly inertData?: Readonly<Record<string, string>>;
}

const SPEC_LABELS: WallLabels = { root: 'spec', surface: 'a UI spec' };

/**
 * The purity wall of the boundary (FR-004/FR-013/FR-014): an ITERATIVE walk
 * over the input that builds a plain-data clone without ever invoking
 * foreign code — no `JSON.stringify` on the untrusted value (it would call
 * `toJSON` and getters), accessor properties rejected instead of read, and
 * everything after this validates the clone, so mutation of the original
 * between checks can hide nothing (no time-of-check/time-of-use gap).
 *
 * Enforced while walking, each abort producing a named report, never a
 * throw: forbidden keys (`__proto__`/`constructor`/`prototype`), non-data
 * values (functions, symbols, bigints, non-finite numbers, class
 * instances), accessor properties, the byte budget (accumulated as visited,
 * so an over-budget object aborts early), the depth budget, and repeated
 * object references — a UI spec is a JSON tree, and shared references or
 * cycles would let a small payload expand into an unbounded serialized form.
 */
function snapshotPlainData(
  input: unknown,
  maxBytes: number,
  labels: WallLabels = SPEC_LABELS,
): Snapshot {
  const issues: ValidationIssue[] = [];
  const seen = new WeakSet();
  let approxBytes = 0;
  const rootHolder: { data?: unknown } = {};
  const stack: {
    value: unknown;
    path: string;
    depth: number;
    inert: boolean;
    assign: (clone: unknown) => void;
  }[] = [
    {
      assign: (clone) => {
        rootHolder.data = clone;
      },
      depth: 0,
      inert: false,
      path: labels.root,
      value: input,
    },
  ];

  while (stack.length > 0 && issues.length === 0) {
    const item = stack.pop();
    if (item === undefined) {
      break;
    }
    const { value, path, depth, inert, assign } = item;
    if (approxBytes > maxBytes) {
      issues.push({
        code: 'size-budget',
        message: `${labels.root} payload exceeds the ${String(maxBytes)}-byte validation budget`,
        path,
      });
      break;
    }
    if (depth > VALIDATION_MAX_DEPTH) {
      issues.push({
        code: 'depth-budget',
        message: `${labels.root} nesting exceeds the ${String(VALIDATION_MAX_DEPTH)}-level validation depth budget`,
        path,
      });
      break;
    }
    if (value === null) {
      assign(null);
      approxBytes += 4;
      continue;
    }
    if (typeof value === 'string') {
      assign(value);
      approxBytes += value.length + 2;
      continue;
    }
    if (typeof value === 'boolean') {
      assign(value);
      approxBytes += 5;
      continue;
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        issues.push({
          code: 'malformed-spec',
          message: 'non-finite numbers are not data',
          path,
        });
        break;
      }
      assign(value);
      approxBytes += 16;
      continue;
    }
    if (typeof value !== 'object') {
      issues.push({
        code: 'malformed-spec',
        message: `a ${typeof value} value is not data`,
        path,
      });
      break;
    }
    if (seen.has(value)) {
      issues.push({
        code: 'malformed-spec',
        message: 'shared object references and cycles are not a data tree',
        path,
      });
      break;
    }
    seen.add(value);
    approxBytes += 2;
    if (Array.isArray(value)) {
      const clone: unknown[] = [];
      assign(clone);
      for (let index = value.length - 1; index >= 0; index -= 1) {
        const descriptor = Reflect.getOwnPropertyDescriptor(value, index);
        if (descriptor !== undefined && !('value' in descriptor)) {
          issues.push({
            code: 'malformed-spec',
            message: `accessor properties are not data (index ${String(index)})`,
            path: `${path}[${String(index)}]`,
          });
          break;
        }
        const child: unknown = descriptor === undefined ? undefined : descriptor.value;
        const childIndex = index;
        stack.push({
          assign: (childClone) => {
            clone[childIndex] = childClone;
          },
          depth: depth + 1,
          inert,
          path: `${path}[${String(index)}]`,
          value: child ?? null,
        });
      }
    } else {
      if (
        Object.getPrototypeOf(value) !== Object.prototype &&
        Object.getPrototypeOf(value) !== null
      ) {
        issues.push({
          code: 'malformed-spec',
          message: 'only plain objects and arrays are data',
          path,
        });
        break;
      }
      const clone: Record<string, unknown> = {};
      assign(clone);
      for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== 'string') {
          issues.push({
            code: 'malformed-spec',
            message: 'symbol keys are not data',
            path,
          });
          break;
        }
        if (FORBIDDEN_KEYS.has(key) && !inert) {
          issues.push({
            code: 'forbidden-key',
            message: `forbidden key "${key}" is not allowed in ${labels.surface}`,
            path: `${path}.${key}`,
            value: key,
          });
          break;
        }
        const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
        if (descriptor === undefined || !('value' in descriptor)) {
          issues.push({
            code: 'malformed-spec',
            message: `accessor property "${key}" is not data`,
            path: `${path}.${key}`,
          });
          break;
        }
        approxBytes += key.length + 4;
        stack.push({
          assign: (childClone) => {
            if (key === '__proto__') {
              Object.defineProperty(clone, key, {
                configurable: true,
                enumerable: true,
                value: childClone,
                writable: true,
              });
            } else {
              clone[key] = childClone;
            }
          },
          depth: depth + 1,
          inert:
            inert ||
            (depth === 1 && ownEntry(labels.inertData, path.slice(labels.root.length + 1)) === key),
          path: `${path}.${key}`,
          value: descriptor.value,
        });
      }
    }
  }
  if (issues.length === 0 && approxBytes > maxBytes) {
    issues.push({
      code: 'size-budget',
      message: `${labels.root} payload exceeds the ${String(maxBytes)}-byte validation budget`,
      path: labels.root,
    });
  }

  return { data: rootHolder.data, issues };
}

useClassicZodDefaults();

const uiSpecNodeSchema: z.ZodMiniType<UiSpecNode> = z.lazy(() =>
  z.strictObject({
    id: z.optional(z.string()),
    component: z.string(),
    props: z.optional(z.record(z.string(), z.union([z.boolean(), z.number(), z.string()]))),
    action: z.optional(z.union([z.string(), z.record(z.string(), z.string())])),
    collect: z.optional(z.record(z.string(), z.string())),
    slots: z.optional(z.record(z.string(), z.array(z.union([z.string(), uiSpecNodeSchema])))),
  }),
);

const uiSpecSchema = z.strictObject({
  version: z.literal(1),
  actions: z.optional(z.array(z.string().check(z.minLength(1)))),
  root: uiSpecNodeSchema,
});
/** The UI-spec schema, typed loosely for tests/zod-parity.spec.ts alone; the entry does not export it. */
export const uiSpecShape: { safeParse(data: unknown): unknown } = uiSpecSchema;

/**
 * The declared bounds of a number prop as the message names them, or null
 * when the value lies inside them (S18). Bounds are inclusive.
 */
function locatedIssue(
  code: ValidationIssue['code'],
  path: string,
  value: string | undefined,
  message: string,
): ValidationIssue {
  return { code, message, path, value };
}

function rangeViolation(value: number, constraint: CatalogPropConstraint): string | null {
  const { minimum, maximum } = constraint;
  const below = minimum !== undefined && value < minimum;
  const above = maximum !== undefined && value > maximum;
  if (!below && !above) {
    return null;
  }
  if (minimum !== undefined && maximum !== undefined) {
    return `between ${String(minimum)} and ${String(maximum)}`;
  }
  return minimum === undefined ? `at most ${String(maximum)}` : `at least ${String(minimum)}`;
}

/** What every node check of one validation run shares. */
interface CheckContext {
  readonly closedTree: boolean | undefined;
  readonly declaredActions: ReadonlySet<string>;
  readonly entries: Readonly<Record<string, CatalogEntry>>;
  readonly issues: ValidationIssue[];
  readonly scope: NodeValidationScope;
  readonly allowedUrlOrigins: readonly string[] | undefined;
  /** Whether the node sits below a table cell, at any depth (158 D3). */
  readonly insideCell?: boolean;
  readonly insideProsePreview?: boolean;
  readonly inlineTranscriptsOnly?: boolean | undefined;
  /** Check values observable during a DOM write, before coupled node rules apply. */
  readonly propWrite?: boolean | undefined;
}

/**
 * The URL policy over one prop value (S20, S21): applied to every string
 * under a URL-typed prop, whatever else the constraint says about it.
 */
function checkUrl(
  component: string,
  name: string,
  value: boolean | number | string,
  constraint: CatalogPropConstraint,
  path: string,
  context: CheckContext,
): void {
  const artifactSrc = component === 'ki-artifact' && name === 'src';
  if (typeof value !== 'string' || (!artifactSrc && !isUrlProp(name, constraint))) {
    return;
  }
  const violation =
    urlViolation(value, context.allowedUrlOrigins) ??
    (artifactSrc && artifactPreviewUrl(value) === undefined
      ? { code: 'url-scheme' as const, reason: 'must be an absolute HTTPS URL without credentials' }
      : component === 'ki-source' && name === 'href' && value.trim() === ''
        ? { code: 'url-scheme' as const, reason: 'must be non-blank when supplied' }
        : null);
  if (violation !== null) {
    context.issues.push(
      locatedIssue(
        violation.code,
        path,
        value,
        `${component} URL prop "${name}" ${violation.reason}`,
      ),
    );
  }
}

function checkSerializedViewerInput(
  component: string,
  name: string,
  value: string,
  path: string,
  issues: ValidationIssue[],
): void {
  const json = component === 'ki-json-viewer' && name === 'json';
  const files = component === 'ki-file-tree' && name === 'files-json';
  if (!json && !files) return;
  try {
    const data: unknown = JSON.parse(value);
    if (json || (Array.isArray(data) && data.every(isFile))) return;
  } catch {
    // Invalid JSON and invalid file records both reject the prop.
  }
  issues.push({
    code: 'invalid-prop-type',
    message: `${component} prop "${name}" expects ${json ? 'serialized JSON' : 'a serialized array of valid file records'}`,
    path,
  });
}

export function acceptsNumberOrString(value: unknown): value is number | string {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

export function acceptsEnumValue(value: unknown, constraint: CatalogPropConstraint): boolean {
  return (
    typeof value === 'string' &&
    (constraint.values?.includes(value) === true ||
      constraint.deprecatedValues?.includes(value) === true)
  );
}

function propTypeIssue(
  component: string,
  name: string,
  expected: string,
  path: string,
  value: unknown,
): ValidationIssue {
  return locatedIssue(
    'invalid-prop-type',
    path,
    String(value),
    `${component} prop "${name}" expects ${expected}`,
  );
}

function checkProp(
  component: string,
  name: string,
  value: boolean | number | string,
  constraint: CatalogPropConstraint,
  path: string,
  issues: ValidationIssue[],
): void {
  if (constraint.scene !== undefined && typeof value === 'string') {
    if (typeof constraint.scene.issues !== 'function') {
      issues.push({
        code: 'invalid-scene',
        message: 'This scene requires a local Animation catalog validator.',
        path,
      });
      return;
    }
    for (const detail of constraint.scene.issues(value)) {
      issues.push({
        code: 'invalid-scene',
        sceneCode: detail.code,
        message: detail.message,
        path: detail.path ? `${path}.${detail.path}` : path,
      });
    }
    return;
  }
  if (constraint.structured !== undefined) {
    if (
      typeof value !== 'string' ||
      !acceptsChartProp(readChartProp(value, constraint.structured), constraint.structured)
    ) {
      issues.push({
        code: 'invalid-prop-type',
        message: `${component} prop "${name}" does not match the ${constraint.structured} schema`,
        path,
      });
    }
    return;
  }
  switch (constraint.type) {
    case 'boolean':
    case 'number':
    case 'string': {
      if (typeof value !== constraint.type) {
        issues.push(propTypeIssue(component, name, `a ${constraint.type} value`, path, value));
        return;
      }
      if (
        component === 'ki-data-table' &&
        typeof value === 'string' &&
        !validDataTableProp(name, value)
      ) {
        issues.push({
          code: 'invalid-prop-type',
          message: `ki-data-table prop "${name}" does not match the documented JSON shape`,
          path,
        });
        return;
      }
      if (typeof value === 'string')
        checkSerializedViewerInput(component, name, value, path, issues);
      const range = typeof value === 'number' ? rangeViolation(value, constraint) : null;
      if (range !== null) {
        issues.push(
          locatedIssue(
            'prop-out-of-range',
            path,
            String(value),
            `${component} prop "${name}" must be ${range}`,
          ),
        );
      }
      return;
    }
    case 'number-or-string': {
      if (!acceptsNumberOrString(value)) {
        issues.push(propTypeIssue(component, name, `a number or string value`, path, value));
      }
      return;
    }
    case 'enum': {
      const values = constraint.values ?? [];
      if (!acceptsEnumValue(value, constraint)) {
        issues.push(
          propTypeIssue(
            component,
            name,
            `one of ${values.map((allowed) => `"${allowed}"`).join(', ')}`,
            path,
            value,
          ),
        );
      }
      return;
    }
  }
}

/**
 * The required props of one node (S16): every prop its catalog entry marks
 * `required` must be present, and a string must name something — a blank
 * value satisfies the type but leaves the control as unnamed as an absent
 * one. A wrong-typed value is `checkProp`'s finding, never a second issue
 * here.
 */
function checkRequiredProps(
  node: UiSpecNode,
  entry: CatalogEntry,
  path: string,
  issues: ValidationIssue[],
  propWrite: boolean,
): void {
  for (const [name, constraint] of Object.entries(entry.props)) {
    if (constraint.required !== true) {
      continue;
    }
    const value = ownEntry(node.props, name);
    // `allowEmpty` admits the exact empty string as a deliberate value
    // (spec 037: a decorative image's alt); white space alone stays blank.
    const deliberatelyEmpty = constraint.allowEmpty === true && value === '';
    const blank = typeof value === 'string' && value.trim() === '' && !deliberatelyEmpty;
    if (blank || (value === undefined && !propWrite)) {
      issues.push(
        locatedIssue(
          'missing-required-prop',
          `${path}.props.${name}`,
          name,
          blank
            ? `${node.component} requires a non-blank value for the prop "${name}"`
            : `${node.component} requires the prop "${name}"`,
        ),
      );
    }
  }
}

/**
 * The id checks of one node (spec 035 FR-001): grammar, then uniqueness
 * against every id already seen in the same document.
 */
function checkId(
  node: UiSpecNode,
  path: string,
  ids: Map<string, string>,
  issues: ValidationIssue[],
): void {
  if (node.id === undefined) {
    return;
  }
  if (!NODE_ID_GRAMMAR.test(node.id)) {
    issues.push(
      locatedIssue(
        'invalid-id',
        `${path}.id`,
        node.id,
        `node id "${node.id}" does not match ${NODE_ID_GRAMMAR.source}`,
      ),
    );
    return;
  }
  if (ids.has(node.id)) {
    issues.push(
      locatedIssue(
        'duplicate-id',
        `${path}.id`,
        node.id,
        `node id "${node.id}" is already used by another node`,
      ),
    );
    return;
  }
  ids.set(node.id, node.component);
}

/** One validated tree, or the set of roots that make up a live surface. */
export interface NodeValidationScope {
  readonly ids: Map<string, string>;
  readonly commandTargets: { readonly id: string; readonly path: string }[];
  /** Every `idref` prop value of the scope, resolved after all nodes (spec 152). */
  readonly references: { readonly id: string; readonly path: string }[];
  /** Every `collect` target of the scope, resolved after all nodes (spec 153). */
  readonly collects: { readonly id: string; readonly path: string }[];
  /** The ids of the scope's nodes whose entry declares a value to collect. */
  readonly collectable: Set<string>;
}

/** A fresh scope for one tree or one live surface state. */
export function createValidationScope(): NodeValidationScope {
  return {
    collectable: new Set<string>(),
    collects: [],
    commandTargets: [],
    ids: new Map<string, string>(),
    references: [],
  };
}

function checkDialogCommand(node: UiSpecNode, path: string, context: CheckContext): void {
  const command = node.props?.['command'];
  const target = node.props?.['commandfor'];
  if (!isDialogInvoker(node.component) || (command === undefined && target === undefined)) {
    return;
  }
  if (!isDialogCommand(command)) {
    context.issues.push({
      code: 'invalid-command',
      message: 'a dialog invoker requires show-modal, close or request-close',
      path: `${path}.props.command`,
    });
  } else if (typeof target !== 'string' || !NODE_ID_GRAMMAR.test(target)) {
    context.issues.push({
      code: 'invalid-command-target',
      message: 'a dialog invoker requires a valid node id in commandfor',
      path: `${path}.props.commandfor`,
    });
  } else {
    context.scope.commandTargets.push({ id: target, path: `${path}.props.commandfor` });
  }
}

/** Resolves references only after every node in the scope has been checked. */
export function checkCommandTargets(scope: NodeValidationScope): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  for (const { id, path } of scope.commandTargets) {
    if (scope.ids.get(id) !== DIALOG_TAG) {
      issues.push(
        locatedIssue(
          'invalid-command-target',
          path,
          id,
          `commandfor "${id}" must refer to a ${DIALOG_TAG} in the same surface`,
        ),
      );
    }
  }
  // Spec 152: a reference names a node of the same spec or surface. An id
  // no node carries would resolve in the host page, outside the surface.
  for (const { id, path } of scope.references) {
    if (!scope.ids.has(id)) {
      issues.push(
        locatedIssue(
          'invalid-reference',
          path,
          id,
          `"${id}" names no node of the same surface; a reference may only name a node id of the spec`,
        ),
      );
    }
  }
  // Spec 153: a collected field is a node of the same spec or surface whose
  // entry declares a value; anything else would leave the action short.
  for (const { id, path } of scope.collects) {
    const component = scope.ids.get(id);
    if (component === undefined) {
      issues.push(
        locatedIssue(
          'collect-unknown-node',
          path,
          id,
          `collect names "${id}", which no node of the same surface carries as its id`,
        ),
      );
    } else if (!scope.collectable.has(id)) {
      issues.push(
        locatedIssue(
          'collect-no-value',
          path,
          id,
          `collect names "${id}", a ${component} that declares no checked, selected or value to collect`,
        ),
      );
    }
  }
  return issues;
}

/** One declared action name, or `undeclared-action` at `path`. */
function checkDeclaredAction(action: string, path: string, context: CheckContext): void {
  if (!context.declaredActions.has(action)) {
    context.issues.push(
      locatedIssue(
        'undeclared-action',
        path,
        action,
        `action "${action}" is not declared in the spec's action list`,
      ),
    );
  }
}

/**
 * A node's binding (FR-005; spec 154 FR-001, FR-002). Primitives and
 * decorative glyphs never bind, in either form; markdown delegates native
 * interaction to its links and copy buttons, and source links navigate
 * natively. A binding by name names a declared action. A binding per event
 * binds at least one event, each an own key of the entry's `events`, each to
 * a declared action.
 */
function checkAction(
  node: UiSpecNode,
  entry: CatalogEntry | undefined,
  path: string,
  context: CheckContext,
): void {
  const { action } = node;
  if (action === undefined) {
    return;
  }
  const at = `${path}.action`;
  const native = isNativePrimitive(node.component);
  if (
    native ||
    node.component === 'ki-icon' ||
    node.component === 'ki-feature-icon' ||
    node.component === 'ki-markdown' ||
    sourceTags.has(node.component)
  ) {
    context.issues.push(
      locatedIssue(
        'action-not-allowed',
        at,
        typeof action === 'string' ? action : node.component,
        `the ${native ? 'native ' : ''}element ${node.component} cannot bind an action`,
      ),
    );
    return;
  }
  if (typeof action === 'string') {
    checkDeclaredAction(action, at, context);
    return;
  }
  const bindings = Object.entries(action);
  if (bindings.length === 0) {
    context.issues.push({
      code: 'malformed-spec',
      message: `${node.component} binds an action per event but names no event; name at least one, or bind an action by name`,
      path: at,
    });
    return;
  }
  for (const [event, name] of bindings) {
    if (entry !== undefined && ownEntry(entry.events, event) === undefined) {
      const declared = Object.keys(entry.events);
      context.issues.push({
        code: 'undeclared-event',
        message: `${node.component} declares no event "${event}"; ${
          declared.length === 0
            ? 'it declares no event, so bind an action by name'
            : `its events are ${declared.join(', ')}`
        }`,
        path: `${at}.${event}`,
        value: event,
      });
    }
    checkDeclaredAction(name, `${at}.${event}`, context);
  }
}

/**
 * The checks of one node's `collect` that need no other node (spec 153):
 * it requires an action, a bounded number of entries, and names that do not
 * shadow the node's own props. Each target id is resolved later against the
 * whole scope.
 */
function checkCollect(
  node: UiSpecNode,
  entry: CatalogEntry | undefined,
  path: string,
  context: CheckContext,
): void {
  const { collect } = node;
  if (collect === undefined) {
    return;
  }
  const at = `${path}.collect`;
  if (node.action === undefined) {
    context.issues.push({
      code: 'collect-without-action',
      message: `${node.component} collects fields but binds no action that could carry them`,
      path: at,
    });
    return;
  }
  const entries = Object.entries(collect);
  if (entries.length > COLLECT_MAX_ENTRIES) {
    context.issues.push({
      code: 'collect-budget',
      message: `${node.component} collects ${String(entries.length)} fields; at most ${String(COLLECT_MAX_ENTRIES)} are allowed`,
      path: at,
      value: String(entries.length),
    });
    return;
  }
  for (const [name, id] of entries) {
    const detailField = Object.values(entry?.actionDetails ?? {}).some((fields) =>
      Object.hasOwn(fields, name),
    );
    if (entry !== undefined && (ownEntry(entry.props, name) !== undefined || detailField)) {
      context.issues.push({
        code: 'collect-key-conflict',
        message: `${node.component} reserves "${name}"; a collected value may not take its name`,
        path: `${at}.${name}`,
        value: name,
      });
    } else {
      context.scope.collects.push({ id, path: `${at}.${name}` });
    }
  }
}

/**
 * A reference prop's value (spec 152): a node id by grammar, resolved
 * against the whole scope once every node is known.
 */
function checkReference(
  value: boolean | number | string,
  constraint: CatalogPropConstraint,
  path: string,
  context: CheckContext,
): void {
  if (constraint.format !== 'idref' || typeof value !== 'string') {
    return;
  }
  if (!NODE_ID_GRAMMAR.test(value)) {
    context.issues.push({
      code: 'invalid-reference',
      message: `"${value}" is not a node id; a reference may only name a node id of the spec`,
      path,
      value,
    });
    return;
  }
  context.scope.references.push({ id: value, path });
}

/**
 * A form-action `type` (an enum offering `button` with `submit` or `reset`)
 * accepts only `button` in a spec (spec 152 FR-005): a spec owns no form,
 * so any other value could only submit or reset the host page's form. The
 * built-in catalog already offers `button` alone; this holds every catalog.
 */
function checkFormAction(
  component: string,
  name: string,
  value: boolean | number | string,
  constraint: CatalogPropConstraint,
  path: string,
  issues: ValidationIssue[],
): void {
  if (
    name === 'type' &&
    constraint.type === 'enum' &&
    constraint.values?.includes('button') === true &&
    (value === 'submit' || value === 'reset') &&
    acceptsEnumValue(value, constraint)
  ) {
    issues.push({
      code: 'invalid-prop-type',
      message: `${component} prop "type" "${value}" would act on the host page's form; a spec may only use "button"`,
      path,
      value,
    });
  }
}

function checkDecisionTargets(
  node: UiSpecNode,
  path: string,
  issues: ValidationIssue[],
  propWrite: boolean,
): void {
  if (
    !propWrite &&
    node.component === 'ki-checkpoint' &&
    ownEntry(node.props, 'restorable') === true
  ) {
    const id = ownEntry(node.props, 'checkpoint-id');
    if (id === undefined || (typeof id === 'string' && id.trim() === '')) {
      issues.push({
        code: 'missing-required-prop',
        message: 'ki-checkpoint requires a nonblank checkpoint-id when restorable is true',
        path: `${path}.props.checkpoint-id`,
      });
    }
  }
  if (node.component !== 'ki-plan') return;

  const source = ownEntry(node.props, 'steps');
  const proposed = !propWrite && ownEntry(node.props, 'state') === 'proposed';
  if (source === undefined) {
    const children = node.slots?.[''];
    if (
      proposed &&
      (!children?.length ||
        children.some((child) => typeof child === 'string' || child.component !== 'ki-plan-step'))
    ) {
      issues.push({
        code: 'missing-required-prop',
        message: 'a proposed ki-plan requires steps or ki-plan-step children',
        path: `${path}.props.steps`,
      });
    }
    return;
  }
  if (typeof source !== 'string') return;

  let steps: unknown;
  try {
    steps = JSON.parse(source);
  } catch {
    // The same diagnostic covers malformed JSON and a misplaced JSON value.
  }
  const state = builtInCatalog.components['ki-plan-step']?.props['state'];
  if (
    !Array.isArray(steps) ||
    (proposed && steps.length === 0) ||
    steps.some((step: unknown) => {
      if (step === null || typeof step !== 'object' || Array.isArray(step)) return true;
      const fields = step as Record<string, unknown>;
      const text = ownEntry(fields, 'text');
      const status = ownEntry(fields, 'state');
      const detail = ownEntry(fields, 'detail');
      return (
        typeof text !== 'string' ||
        !text.trim() ||
        typeof status !== 'string' ||
        !state ||
        !acceptsEnumValue(status, state) ||
        (detail !== undefined && typeof detail !== 'string') ||
        Object.keys(fields).some((key) => key !== 'text' && key !== 'state' && key !== 'detail')
      );
    })
  ) {
    issues.push({
      code: 'invalid-prop-type',
      message:
        'ki-plan steps must be a JSON array of named steps with a declared state and optional text detail',
      path: `${path}.props.steps`,
    });
  }
}

/**
 * The value an untrusted name resolves to in a catalog record, by OWN
 * property only. Catalogs are plain objects: `in` or bare indexing would
 * resolve `toString`, `constructor` or `hasOwnProperty` through the
 * prototype chain and accept an undeclared component, prop or slot (028 S20).
 * Internal: shared with the renderers, not part of the package's surface.
 */
export function ownEntry<T>(
  record: Readonly<Record<string, T>> | undefined,
  name: string,
): T | undefined {
  return record !== undefined && Object.hasOwn(record, name) ? record[name] : undefined;
}

function checkChartPlot(
  node: UiSpecNode,
  entry: CatalogEntry,
  path: string,
  context: CheckContext,
): void {
  const { issues } = context;
  if (node.component !== 'ki-chart') return;
  const type = ownEntry(node.props, 'type');
  const plot = chartPlotContract(type, entry.props);
  if (!plot) {
    issues.push({
      code: type === undefined ? 'missing-required-prop' : 'invalid-prop-type',
      message: 'ki-chart requires an eligible plot type',
      path: `${path}.props.type`,
    });
    return;
  }
  const priorIssues = issues.length;
  const allowed: Readonly<Record<string, ChartPlotProfile>> = {
    ...plot.required,
    ...plot.optional,
  };
  for (const [name, value] of Object.entries(node.props ?? {})) {
    if (!isChartPlotField(name)) continue;
    const profile = ownEntry(allowed, name);
    if (
      profile !== undefined &&
      acceptsChartPlotProp(value, profile, ownEntry(entry.props, name))
    ) {
      continue;
    }
    issues.push({
      code: 'invalid-prop-type',
      message: `ki-chart prop "${name}" is incompatible with the selected plot type`,
      path: `${path}.props.${name}`,
      value: String(value),
    });
  }
  for (const name of Object.keys(plot.required)) {
    if (ownEntry(node.props, name) !== undefined) continue;
    issues.push({
      code: 'missing-required-prop',
      message: `ki-chart requires "${name}" for the selected plot type`,
      path: `${path}.props.${name}`,
      value: name,
    });
  }
  if (issues.length !== priorIssues) return;
  const problem = chartPlotProblem(type, node.props ?? {});
  if (problem) {
    issues.push({
      code: 'invalid-prop-type',
      message: problem.message,
      path: `${path}.props.${problem.name}`,
      value: problem.name,
    });
  }
  checkChartDestinations(node, path, context);
}

function checkChartDestinations(node: UiSpecNode, path: string, context: CheckContext): void {
  if (node.component !== 'ki-chart' || ownEntry(node.props, 'type') !== 'bar-list') return;
  const href = ownEntry(node.props, 'href-field');
  const data = ownEntry(node.props, 'data');
  if (typeof href !== 'string' || typeof data !== 'string') return;
  const field = (readChartProp(href, 'chart-field') as { field: string } | undefined)?.field;
  const rows = (
    readChartProp(data, 'chart-data') as { rows?: Record<string, unknown>[] } | undefined
  )?.rows;
  if (!field) return;
  for (const [index, row] of (rows ?? []).entries()) {
    const destination = ownEntry(row, field);
    if (typeof destination !== 'string' || !destination.trim()) continue;
    checkUrl(
      node.component,
      'href',
      destination,
      { type: 'string', description: '' },
      `${path}.props.data.rows[${String(index)}]`,
      context,
    );
  }
}

const PROSE_PREVIEW_CHILDREN: ReadonlySet<string> = new Set([
  'div',
  'p',
  'h2',
  'h3',
  'h4',
  'strong',
  'em',
]);

function displayChildViolation(
  parent: UiSpecNode,
  child: string,
  context: CheckContext,
): string | null {
  if (parent.component === 'ki-description-list' && child !== 'ki-description') {
    return 'ki-description-list accepts only ki-description children; put the field name and value in a ki-description';
  }
  if (parent.component === 'ki-show-more' && ownEntry(parent.props, 'variant') === 'code') {
    return 'ki-show-more in code mode accepts only literal text; supply the code as a string';
  }
  if (context.insideProsePreview === true && !PROSE_PREVIEW_CHILDREN.has(child)) {
    return 'ki-show-more accepts only noninteractive prose; use text or simple prose elements and move controls outside the preview';
  }
  return null;
}

const overlayChildren: Readonly<Record<string, string>> = {
  'ki-command-palette': 'ki-command',
  'ki-user-menu': 'ki-menu-item',
  'ki-notification-center': 'ki-notification',
  'ki-tour': 'ki-tour-step',
};

function overlayChildViolation(parent: string, child: UiSpecNode | string): string | null {
  const allowed = ownEntry(overlayChildren, parent);
  if (!allowed) {
    return parent === 'ki-command' && typeof child !== 'string'
      ? 'ki-command accepts only plain text'
      : null;
  }
  if (typeof child === 'string') {
    return child.trim() ? `${parent} accepts only direct ${allowed} children` : null;
  }
  if (child.component !== allowed) return `${parent} accepts only direct ${allowed} children`;
  const type = ownEntry(child.props, 'type');
  return parent === 'ki-user-menu' && type !== undefined && type !== 'item'
    ? 'ki-user-menu accepts only plain ki-menu-item actions'
    : null;
}

function hasInlineTranscript(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  try {
    const segments: unknown = JSON.parse(value);
    return (
      Array.isArray(segments) &&
      segments.some((segment: unknown) => {
        if (segment === null || typeof segment !== 'object') return false;
        const { start, end, text } = segment as Record<string, unknown>;
        return (
          typeof start === 'number' &&
          Number.isFinite(start) &&
          start >= 0 &&
          typeof end === 'number' &&
          Number.isFinite(end) &&
          end > start &&
          typeof text === 'string'
        );
      })
    );
  } catch {
    return false;
  }
}

function checkTranscriptSource(node: UiSpecNode, path: string, context: CheckContext): void {
  if (
    context.inlineTranscriptsOnly === true &&
    node.component === 'ki-transcript' &&
    !hasInlineTranscript(ownEntry(node.props, 'segments'))
  ) {
    context.issues.push({
      code: 'missing-required-prop',
      message: 'ki-transcript requires inline segments on this offline surface',
      path: `${path}.props.segments`,
      value: 'segments',
    });
  }
}

const ARIA_TEXT: CatalogPropConstraint = { type: 'string', description: '' };
const ARIA_PROPS: Readonly<Record<string, CatalogPropConstraint>> = {
  'aria-label': ARIA_TEXT,
  'aria-description': ARIA_TEXT,
  'aria-hidden': { type: 'enum', values: ['true', 'false'], description: '' },
  'aria-live': { type: 'enum', values: ['off', 'polite', 'assertive'], description: '' },
};

/** Global accessibility semantics written only as guarded ARIA attributes. */
export function ariaProp(name: string): CatalogPropConstraint | undefined {
  return ownEntry(ARIA_PROPS, name);
}

/** Validates a catalog prop before any bindings or component references are resolved. */
export function validateCatalogProp(
  tag: string,
  name: string,
  value: string | number | boolean,
  constraint: CatalogPropConstraint,
): ValidationIssue | undefined {
  const issues: ValidationIssue[] = [];
  const path = `props.${name}`;
  checkProp(tag, name, value, constraint, path, issues);
  checkFormAction(tag, name, value, constraint, path, issues);
  if (typeof value === 'string') {
    if (
      constraint.required === true &&
      value.trim() === '' &&
      !(constraint.allowEmpty === true && value === '')
    ) {
      return { code: 'missing-required-prop', message: `${tag} requires "${name}"`, path };
    }
    const violation = isUrlProp(name, constraint) ? urlViolation(value, undefined) : null;
    if (violation !== null) {
      return {
        code: violation.code,
        message: `${tag} URL prop "${name}" ${violation.reason}`,
        path,
        value,
      };
    }
  }
  return issues[0];
}

function checkNode(node: UiSpecNode, path: string, context: CheckContext): void {
  const { entries, issues, scope } = context;
  if (context.closedTree === true && isNativePrimitive(node.component)) {
    issues.push({
      code: 'native-primitive-not-allowed',
      message: 'a closed tree only accepts literal catalog components',
      path: `${path}.component`,
      value: node.component,
    });
    return;
  }
  checkId(node, path, scope.ids, issues);
  const entry = ownEntry(entries, node.component);
  if (node.id !== undefined && entry !== undefined && collectedValueProp(entry) !== undefined) {
    scope.collectable.add(node.id);
  }
  if (entry === undefined) {
    issues.push({
      code: 'unknown-component',
      message: `component "${node.component}" is outside the catalog`,
      path: `${path}.component`,
      value: node.component,
    });
  }
  const priorIssues = issues.length;
  for (const [name, value] of Object.entries(node.props ?? {})) {
    const constraint = ownEntry(entry?.props, name) ?? ariaProp(name);
    if (entry !== undefined && constraint === undefined) {
      issues.push({
        code: 'unknown-prop',
        message: `${node.component} declares no prop "${name}"`,
        path: `${path}.props.${name}`,
        value: name,
      });
      continue;
    }
    if (constraint !== undefined) {
      const propPath = `${path}.props.${name}`;
      checkProp(node.component, name, value, constraint, propPath, issues);
      if (
        node.component === 'ki-time-slot-picker' &&
        name === 'slots-json' &&
        typeof value === 'string' &&
        !validTimeSlots(value)
      ) {
        issues.push({
          code: 'invalid-prop-type',
          message:
            'slots-json expects a JSON array with unique offset-qualified starts, ordered ends and boolean availability',
          path: propPath,
        });
      }
      checkFormAction(node.component, name, value, constraint, propPath, issues);
      checkUrl(node.component, name, value, constraint, propPath, context);
      checkReference(value, constraint, propPath, context);
    }
  }
  if (entry !== undefined) {
    const propWrite = context.propWrite === true;
    checkRequiredProps(node, entry, path, issues, propWrite);
    checkDecisionTargets(node, path, issues, propWrite);
    checkTranscriptSource(node, path, context);
    if (propWrite) {
      // Sources can change as a consequence of another prop being written.
      checkChartDestinations(node, path, context);
      if (node.component === 'ki-workflow') checkWorkflowEdges(node, path, issues);
      return;
    }
    if (node.component === 'ki-source' && ownEntry(node.props, 'href') === undefined) {
      const excerpt = ownEntry(node.props, 'snippet');
      if (typeof excerpt !== 'string' || excerpt.trim() === '') {
        issues.push({
          code: 'missing-required-prop',
          message: 'ki-source requires an excerpt when there is no destination',
          path: `${path}.props.snippet`,
          value: 'snippet',
        });
      }
    }
    if (node.component === 'ki-workflow') checkWorkflow(node, path, issues);
    if (issues.length === priorIssues) {
      checkDialogCommand(node, path, context);
      checkChartPlot(node, entry, path, context);
    }
    // The image contract requires a description only for informative media.
    if (node.component === 'ki-image' && ownEntry(node.props, 'decorative') !== true) {
      const alt = ownEntry(node.props, 'alt');
      if (alt === undefined || (typeof alt === 'string' && alt.trim() === '')) {
        issues.push({
          code: 'missing-required-prop',
          message: 'ki-image requires non-blank alt text unless decorative is true',
          path: `${path}.props.alt`,
          value: 'alt',
        });
      }
    }
  }
  if (
    node.component === 'ki-command' &&
    !ownEntry(node.slots, '')?.some((child) => typeof child === 'string' && child.trim())
  ) {
    issues.push({
      code: 'invalid-child',
      message: 'ki-command requires nonblank default-slot text',
      path: `${path}.slots.`,
    });
  }
  checkAction(node, entry, path, context);
  checkCollect(node, entry, path, context);
  // Below a cell, at any depth, no table sits: tables never nest (158 D3).
  const childContext: CheckContext = isTableCell(node.component)
    ? { ...context, insideCell: true }
    : node.component === 'ki-show-more'
      ? { ...context, insideProsePreview: true }
      : context;
  for (const [slotName, children] of Object.entries(node.slots ?? {})) {
    if (entry !== undefined && !Object.hasOwn(entry.slots, slotName)) {
      issues.push({
        code: 'unknown-slot',
        message: `${node.component} declares no slot "${slotName}"`,
        path: `${path}.slots.${slotName}`,
        value: slotName,
      });
    }
    // The last accepted element child, so a table's order is checked against it.
    let previous: string | undefined;
    children.forEach((child, index) => {
      const childPath = `${path}.slots.${slotName}[${String(index)}]`;
      if (typeof child === 'string') {
        const textual =
          overlayChildViolation(node.component, child) ??
          (node.component === 'ki-description-list'
            ? displayChildViolation(node, 'text', childContext)
            : textViolation(node.component));
        if (textual !== null) {
          issues.push({ code: 'invalid-child', message: textual, path: childPath });
        }
        return;
      }
      const misplaced =
        displayChildViolation(node, child.component, childContext) ??
        overlayChildViolation(node.component, child) ??
        contentModelViolation(node.component, child.component, previous) ??
        (childContext.insideCell === true ? belowCellViolation(child.component) : null);
      if (misplaced === null) {
        previous = child.component;
      } else {
        issues.push({
          code: 'invalid-child',
          message: misplaced,
          path: childPath,
          value: child.component,
        });
      }
      checkNode(child, childPath, childContext);
    });
  }
}

/** Freezes a catalog entry or definition before exposing it to callers. */
export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
    Object.freeze(value);
  }
  return value;
}

/**
 * Crosses untrusted input to a plain-data clone through the purity wall
 * (string input is parsed as JSON after a byte-budget pre-check; object input
 * is snapshotted without invoking foreign code). Returns the clone plus any
 * issues; on a non-empty `issues`, `data` is undefined. The guarded renderer
 * (spec 028) reuses this so both boundaries share one purity wall (Art. I).
 */
export function toPlainData(
  input: unknown,
  maxBytes: number = VALIDATION_MAX_BYTES,
  labels: WallLabels = SPEC_LABELS,
): { data: unknown; issues: readonly ValidationIssue[] } {
  if (typeof input === 'string') {
    const byteLength = utf8Bytes(input);
    if (byteLength > maxBytes) {
      return {
        data: undefined,
        issues: [
          {
            code: 'size-budget',
            message: `${labels.root} payload of ${String(byteLength)} bytes exceeds the ${String(maxBytes)}-byte validation budget`,
            path: '',
          },
        ],
      };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(input);
    } catch {
      return {
        data: undefined,
        issues: [
          { code: 'malformed-spec', message: `the ${labels.root} is not valid JSON`, path: '' },
        ],
      };
    }
    return snapshotPlainData(parsed, maxBytes, labels);
  }
  return snapshotPlainData(input, maxBytes, labels);
}

/** What one validation run is checked against, beyond the spec itself. */
export interface ValidationContext {
  /** Trusted synchronous lookup for named page-pattern datasets. Unknown names return undefined. */
  readonly resolveSource?: ((name: string) => unknown) | undefined;
  /** The catalog in use (spec 032); absent, the built-in generated catalog. */
  readonly catalog?: Catalog | undefined;
  /** Accept only literal catalog component nodes and slot text (spec 301). */
  readonly closedTree?: boolean | undefined;
  /**
   * The allowed origins of URL props (FR-018). Absent, URL props are held to
   * the scheme allowlist alone. Present — even empty — every URL prop value
   * must be an absolute http(s) URL whose origin is listed exactly as
   * `URL.origin` prints it (`https://cdn.example.com`); relative references
   * are rejected, and an entry in any other form matches nothing.
   */
  readonly allowedUrlOrigins?: readonly string[] | undefined;
  /** Require inline cues when transcripts cannot fetch their source. */
  readonly inlineTranscriptsOnly?: boolean | undefined;
}

/**
 * Validates already-plain data (a `toPlainData` clone) against the catalog
 * in use: neutral-format shape, catalog membership, prop types, required
 * props, numeric bounds, the URL policy, declared actions and slots. Returns
 * the typed spec alongside the report so a caller that will render (spec
 * 028) never re-parses. Never touches untrusted input directly. A caller
 * providing a scope resolves its command references after validating all
 * participating roots. The report names the root by `rootPath`. A
 * `fragment` is a live op's node: its placement is checked where it lands,
 * on the batch's resulting state, never as a root of its own (spec 158 D4).
 * `propWrite` is the attribute-facing projection of a live node. Its whole
 * contract is validated separately on the resulting state.
 */
export function validatePlainData(
  data: unknown,
  context: ValidationContext = {},
  scope?: NodeValidationScope,
  {
    fragment = false,
    rootPath = 'root',
    blockPage = !fragment,
    requireBlockIds = fragment,
    maxExpandedBytes = VALIDATION_MAX_BYTES,
    propWrite = false,
  }: {
    readonly fragment?: boolean;
    readonly rootPath?: string;
    readonly blockPage?: boolean;
    readonly requireBlockIds?: boolean;
    readonly maxExpandedBytes?: number;
    readonly propWrite?: boolean;
  } = {},
): ValidationReport & { spec?: UiSpec } {
  const expanded = expandBlocks(
    data,
    blockPage,
    rootPath,
    requireBlockIds,
    context.resolveSource,
    context.closedTree,
  );
  if (expanded.issues.length > 0) return { issues: expanded.issues, ok: false };
  if (expanded.expanded) {
    // Expansion can repeat copy and synthesize nodes. Charge the ordinary
    // output independently of the already bounded authored input.
    const wall = toPlainData(expanded.data, maxExpandedBytes);
    if (wall.issues.length > 0) return { issues: wall.issues, ok: false };
  }
  normalizeChartProps(expanded.data);
  const parsed = uiSpecSchema.safeParse(expanded.data);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((issue) => ({
        code: 'malformed-spec',
        message: issue.message,
        path: ['spec', ...issue.path.map(String)].join('.'),
      })),
      ok: false,
    };
  }

  const issues: ValidationIssue[] = [];
  const { root } = parsed.data;
  const misplaced = fragment ? null : rootViolation(root.component);
  if (misplaced !== null) {
    issues.push({
      code: 'invalid-child',
      message: misplaced,
      path: rootPath,
      value: root.component,
    });
  }
  const nodeScope = scope ?? createValidationScope();
  checkNode(root, rootPath, {
    allowedUrlOrigins: context.allowedUrlOrigins,
    closedTree: context.closedTree,
    declaredActions: new Set(parsed.data.actions ?? []),
    entries: (context.catalog ?? builtInCatalog).components,
    issues,
    inlineTranscriptsOnly: context.inlineTranscriptsOnly,
    propWrite,
    scope: nodeScope,
  });
  if (scope === undefined) {
    issues.push(...checkCommandTargets(nodeScope));
  }
  return { issues, ok: issues.length === 0, spec: parsed.data };
}

/**
 * Validates an agent-emitted UI spec against the generated catalog (FR-004).
 * Pure data processing over `input`: no spec content is ever executed —
 * string input is measured against the byte budget (FR-014) before parsing,
 * object input crosses the iterative snapshot wall (budgets enforced while
 * walking, foreign code never invoked, see `snapshotPlainData`) — nothing
 * outside the spec is ever mutated, every check runs on the plain-data
 * clone, and every rejection names its offender. `allowedUrlOrigins`
 * restricts URL props to declared origins (see `ValidationContext`).
 */
export function validateUiSpec(
  input: unknown,
  options: ValidationContext & { readonly maxBytes?: number } = {},
): ValidationReport {
  const { data, issues } = toPlainData(input, options.maxBytes ?? VALIDATION_MAX_BYTES);
  if (issues.length > 0) {
    return { issues, ok: false };
  }
  const report = validatePlainData(data, options, undefined, {
    maxExpandedBytes: options.maxBytes ?? VALIDATION_MAX_BYTES,
  });
  return { issues: report.issues, ok: report.ok };
}
