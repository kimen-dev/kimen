/**
 * Consumer catalog registration (spec 032, Art. VIII): the JSON facade a
 * consuming application puts in front of its own components. A definition
 * is untrusted input — it crosses the same purity wall as UI specs plus a
 * strict schema, every rejection names its offender, and no code path
 * executes from definition data. The produced catalog is a deep-frozen
 * immutable value that `validateUiSpec` and the guarded renderer accept
 * explicitly; the built-in generated catalog remains the default path
 * everywhere, unchanged.
 */
import * as z from 'zod/mini';

import { catalogStructure } from './generated/catalog-structure.js';
import { isNativePrimitive, nativeEntryViolation } from './primitives.js';
import { propNameViolation } from './prop-names.js';
import { isCompatibleSchemaVersion } from './schema-version.js';
import { tagGrammarViolation } from './tag-grammar.js';
import {
  type ActionDetailField,
  type ScalarDetailField,
  validActionDetails,
} from './action-detail.js';
import {
  chartPlotContracts,
  chartPropKinds,
  chartProperty,
  type ChartPropKind,
  isChartPlotField,
} from './chart-props.js';
import type { Catalog, CatalogEntry, CatalogPropConstraint, ValidationIssue } from './validate.js';
import { captureCatalogBase, freezeCatalog } from './provenance.js';
import { toPlainData, VALIDATION_MAX_BYTES } from './validate.js';
import { useClassicZodDefaults } from './zod-defaults.js';

/** Machine-readable registration rejection classes (spec 032 FR-002/FR-004). */
export type RegistrationIssueCode =
  | 'collision'
  | 'depth-budget'
  | 'empty-definition'
  | 'forbidden-key'
  | 'invalid-tag'
  | 'malformed-constraint'
  | 'malformed-definition'
  | 'missing-guidance'
  | 'size-budget'
  | 'unsupported-version';

/**
 * One registration rejection: the violated rule, the location in the
 * definition and the named offender. Pure data in the `ValidationIssue`
 * idiom — messages name identifiers, never echo payload bodies.
 */
export interface RegistrationIssue {
  readonly code: RegistrationIssueCode;
  /** Location in the definition, e.g. `definition.components.acme-kpi-card.props.tone`. */
  readonly path: string;
  readonly message: string;
  /** The offending value named by the issue (tag, field, key). */
  readonly value?: string | undefined;
}

/**
 * The consumer-authored, data-only JSON facade: one entry per component in
 * the exact shape the generated catalog uses (FR-001), keyed by tag.
 */
export interface CatalogDefinition {
  readonly components: Readonly<Record<string, CatalogEntry>>;
}

export interface CatalogCreationOptions {
  /**
   * Base catalog to extend (e.g. the built-in `catalogData`). Definition
   * tags colliding with base tags are rejected fail-closed; base entries
   * are re-snapshotted and frozen into the result. Absent, the result is a
   * standalone catalog of exactly the definition's entries.
   */
  readonly extend?: Catalog;
}

/**
 * The fail-closed outcome of `createCatalog`: a deep-frozen catalog, or the
 * named issues — never a partial catalog, never a throw on bad input.
 */
export type CatalogCreationResult =
  | { readonly ok: true; readonly catalog: Catalog; readonly issues: readonly [] }
  | { readonly ok: false; readonly issues: readonly RegistrationIssue[] };

// The definition schema is exactly as strict as the UI-spec schema (spec
// 027 precedent): unknown keys rejected everywhere, scalar-only constraint
// grammar, the entry shape shared verbatim with the generated catalog.
useClassicZodDefaults();

const propConstraintSchema = z.strictObject({
  allowEmpty: z.optional(z.boolean()),
  default: z.optional(z.union([z.boolean(), z.number(), z.string()])),
  deprecatedValues: z.optional(z.array(z.string())),
  description: z.string(),
  documentedValues: z.optional(z.array(z.string())),
  format: z.optional(z.enum(['idref', 'text', 'url'])),
  maximum: z.optional(z.number()),
  minimum: z.optional(z.number()),
  required: z.optional(z.boolean()),
  structured: z.optional(z.enum(chartPropKinds)),
  type: z.enum(['boolean', 'enum', 'number', 'number-or-string', 'string']),
  values: z.optional(z.array(z.string())),
});

const scalarDetailFieldSchema = z.strictObject({
  type: z.enum([
    'boolean',
    'number',
    'string',
    'scalar',
    'positive-integer',
    'nonnegative-integer',
  ]),
  optional: z.optional(z.boolean()),
  maxLength: z.optional(z.number()),
  maxItems: z.optional(z.number()),
  values: z.optional(z.array(z.string())),
});

const entrySchema = z.strictObject({
  guidanceProps: z.optional(z.array(z.string())),
  propGuidance: z.optional(
    z.array(
      z.strictObject({
        closedSafe: z.optional(z.boolean()),
        field: z.string(),
        plots: z.optional(z.array(z.string())),
        props: z.array(z.string()),
        text: z.string(),
      }),
    ),
  ),
  actionDetails: z.optional(
    z.record(
      z.string(),
      z.record(
        z.string(),
        z.union([
          scalarDetailFieldSchema,
          z.strictObject({ type: z.literal('filter-state'), optional: z.optional(z.boolean()) }),
          z.strictObject({
            type: z.literal('object'),
            optional: z.optional(z.boolean()),
            nullable: z.optional(z.boolean()),
            fields: z.record(z.string(), scalarDetailFieldSchema),
          }),
        ]),
      ),
    ),
  ),
  activationEvent: z.optional(z.string()),
  description: z.string(),
  events: z.record(z.string(), z.string()),
  props: z.record(z.string(), propConstraintSchema),
  slots: z.record(z.string(), z.string()),
  tag: z.string(),
  whenNotToUse: z.string(),
  whenToUse: z.string(),
});

const definitionSchema = z.strictObject({
  components: z.record(z.string(), entrySchema),
});

// A base catalog can legitimately exceed the definition budget (dozens of
// entries with rich guidance); this ceiling still bounds the snapshot walk.
const EXTEND_MAX_BYTES = 8 * 1_024 * 1_024;

const baseSchema = z.record(z.string(), entrySchema);
/** The two registration schemas, typed loosely for tests/zod-parity.spec.ts alone; the entry exports neither. */
export const definitionShape: { safeParse(data: unknown): unknown } = definitionSchema;
export const baseShape: { safeParse(data: unknown): unknown } = baseSchema;

function baseSchemaIssues(error: z.core.$ZodError, path: string): readonly RegistrationIssue[] {
  return error.issues.map((issue) => ({
    code: 'malformed-definition' as const,
    message: issue.message,
    path: [path, ...issue.path.map(String)].join('.'),
  }));
}

type ParsedEntry = z.output<typeof entrySchema>;

const GUIDANCE_FIELDS = ['description', 'whenNotToUse', 'whenToUse'] as const;
const GUIDANCE_FIELD_SET: ReadonlySet<string> = new Set(GUIDANCE_FIELDS);

function toRegistrationIssue(issue: ValidationIssue): RegistrationIssue {
  // The purity wall emits exactly these codes; anything else in context is
  // a malformed definition.
  const code: RegistrationIssueCode =
    issue.code === 'forbidden-key' || issue.code === 'size-budget' || issue.code === 'depth-budget'
      ? issue.code
      : 'malformed-definition';
  return { code, message: issue.message, path: issue.path, value: issue.value };
}

function schemaIssues(error: z.core.$ZodError): readonly RegistrationIssue[] {
  return error.issues.map((issue) => {
    const segments = issue.path.map(String);
    const last = segments.at(-1) ?? '';
    // An absent guidance field is a missing-guidance rejection (S6), not a
    // generic shape error: the classes stay distinct for consumers.
    if (segments[0] === 'components' && segments.length === 3 && GUIDANCE_FIELD_SET.has(last)) {
      return {
        code: 'missing-guidance' as const,
        message: `"${segments[1] ?? ''}" is missing required ${last} guidance`,
        path: ['definition', ...segments].join('.'),
        value: last,
      };
    }
    const code = segments.includes('props')
      ? ('malformed-constraint' as const)
      : ('malformed-definition' as const);
    return {
      code,
      message: issue.message,
      path: ['definition', ...segments].join('.'),
    };
  });
}

function checkConstraint(
  tag: string,
  name: string,
  constraint: ParsedEntry['props'][string],
  path: string,
  issues: RegistrationIssue[],
): void {
  if (constraint.type === 'enum') {
    if (constraint.values === undefined || constraint.values.length === 0) {
      issues.push({
        code: 'malformed-constraint',
        message: `${tag} prop "${name}" declares an enum constraint without values`,
        path,
        value: name,
      });
    } else if (constraint.values.some((value) => value.trim() === '')) {
      issues.push({
        code: 'malformed-constraint',
        message: `${tag} prop "${name}" declares blank enum values`,
        path,
        value: name,
      });
    }
  } else if (constraint.values !== undefined) {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" declares values but is not an enum constraint`,
      path,
      value: name,
    });
  }
  const deprecated = constraint.deprecatedValues;
  if (
    deprecated !== undefined &&
    (constraint.type !== 'enum' ||
      deprecated.length === 0 ||
      new Set(deprecated).size !== deprecated.length ||
      deprecated.some((value) => value.trim() === '' || constraint.values?.includes(value)))
  ) {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" declares deprecatedValues outside a disjoint enum value set`,
      path,
      value: name,
    });
  }
  if (constraint.documentedValues !== undefined && constraint.type !== 'string') {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" declares documentedValues but is not an open string`,
      path,
      value: name,
    });
  }
  const { minimum, maximum } = constraint;
  if ((minimum !== undefined || maximum !== undefined) && constraint.type !== 'number') {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" declares numeric bounds but is not a number constraint`,
      path,
      value: name,
    });
  } else if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" declares a minimum above its maximum`,
      path,
      value: name,
    });
  }
  if (
    constraint.allowEmpty !== undefined &&
    (constraint.type !== 'string' || constraint.required !== true)
  ) {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" declares allowEmpty but is not a required string constraint`,
      path,
      value: name,
    });
  }
  if (constraint.format !== undefined && constraint.type !== 'string') {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" declares a format but is not a string constraint`,
      path,
      value: name,
    });
  }
  if (
    constraint.structured !== undefined &&
    (constraint.type !== 'string' || chartProperty(tag, name) !== constraint.structured)
  ) {
    issues.push({
      code: 'malformed-constraint',
      message: `${tag} prop "${name}" has no matching structured profile`,
      path,
      value: name,
    });
  }
  if (constraint.default !== undefined) {
    const inBounds =
      typeof constraint.default !== 'number' ||
      ((minimum === undefined || constraint.default >= minimum) &&
        (maximum === undefined || constraint.default <= maximum));
    const satisfies =
      constraint.type === 'enum'
        ? typeof constraint.default === 'string' &&
          (constraint.values ?? []).includes(constraint.default)
        : constraint.type === 'number-or-string'
          ? typeof constraint.default === 'number' || typeof constraint.default === 'string'
          : typeof constraint.default === constraint.type && inBounds;
    if (!satisfies) {
      issues.push({
        code: 'malformed-constraint',
        message: `${tag} prop "${name}" default does not satisfy its own constraint`,
        path,
        value: name,
      });
    }
  }
}

/**
 * Why `entry`'s tag cannot be registered, or null. A consumer definition
 * never declares a native primitive (spec 037 D9); an extended base may
 * carry one only as exactly Kimen's definition, as the built-in catalog does.
 */
function entryTagViolation(entry: ParsedEntry, fromBase: boolean): string | null {
  if (!isNativePrimitive(entry.tag)) {
    return tagGrammarViolation(entry.tag);
  }
  if (!fromBase) {
    return 'is a native primitive that only Kimen defines; a consumer definition cannot declare it';
  }
  return nativeEntryViolation(entry.tag, normalizeEntry(entry));
}

/**
 * The registration issue for a prop name spec data must never write as an
 * attribute (shared grammar in prop-names.ts), or null. Handler and reserved
 * names are forbidden keys, like the on* precedent (032 FR-002/FR-015); an
 * exotic name is a malformed constraint.
 */
function propNameIssue(tag: string, name: string, path: string): RegistrationIssue | null {
  switch (propNameViolation(name)) {
    case 'event-handler':
      return {
        code: 'forbidden-key',
        message: `${tag} prop "${name}" uses a forbidden event-handler attribute name; such a name would install executable inline handler code`,
        path,
        value: name,
      };
    case 'reserved':
      return {
        code: 'forbidden-key',
        message: `${tag} prop "${name}" uses a reserved attribute name; spec data never writes style, class, slot or id onto a component`,
        path,
        value: name,
      };
    case 'malformed':
      return {
        code: 'malformed-constraint',
        message: `${tag} prop "${name}" is not a valid attribute name`,
        path,
        value: name,
      };
    case null:
      return null;
  }
}

function checkEntry(
  key: string,
  entry: ParsedEntry,
  issues: RegistrationIssue[],
  pathRoot = 'definition.components',
  restricted = false,
): void {
  const fromBase = pathRoot !== 'definition.components';
  const path = `${pathRoot}.${key}`;
  if (entry.tag !== key) {
    issues.push({
      code: 'malformed-definition',
      message: `entry key "${key}" does not match its tag "${entry.tag}"`,
      path: `${path}.tag`,
      value: entry.tag,
    });
  }
  const tagViolation = entryTagViolation(entry, fromBase);
  if (tagViolation !== null) {
    issues.push({
      code: 'invalid-tag',
      message: `tag "${entry.tag}" ${tagViolation}`,
      path: `${path}.tag`,
      value: entry.tag,
    });
  }
  const action = entry.activationEvent;
  if (action !== undefined && !Object.hasOwn(entry.events, action)) {
    issues.push({
      code: 'malformed-definition',
      message: `"${entry.tag}" activationEvent must name a declared event`,
      path: `${path}.activationEvent`,
      value: action,
    });
  }
  if (entry.actionDetails !== undefined && !validActionDetails(entry.actionDetails, entry.events)) {
    issues.push({
      code: 'malformed-definition',
      message: `"${entry.tag}" actionDetails must bound fields of declared events`,
      path: `${path}.actionDetails`,
    });
  }
  for (const field of GUIDANCE_FIELDS) {
    if (!restricted && entry[field].trim() === '') {
      issues.push({
        code: 'missing-guidance',
        message: `"${entry.tag}" ${field} guidance is required and must not be blank`,
        path: `${path}.${field}`,
        value: field,
      });
    }
  }
  for (const [name, constraint] of Object.entries(entry.props)) {
    const propPath = `${path}.props.${name}`;
    const nameIssue = propNameIssue(entry.tag, name, propPath);
    if (nameIssue !== null) {
      issues.push(nameIssue);
      continue;
    }
    checkConstraint(entry.tag, name, constraint, propPath, issues);
  }
}

const sortedRecord = <T>(entries: Iterable<readonly [string, T]>): Record<string, T> =>
  Object.fromEntries([...entries].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

function normalizeConstraint(input: ParsedEntry['props'][string]): CatalogPropConstraint {
  const constraint: {
    type: CatalogPropConstraint['type'];
    description: string;
    structured?: ChartPropKind;
    values?: readonly string[];
    deprecatedValues?: readonly string[];
    documentedValues?: readonly string[];
    default?: boolean | number | string;
    required?: boolean;
    minimum?: number;
    maximum?: number;
    format?: NonNullable<CatalogPropConstraint['format']>;
    allowEmpty?: boolean;
  } = { description: input.description, type: input.type };
  if (input.structured !== undefined) {
    constraint.structured = input.structured;
  }
  if (input.values !== undefined) {
    constraint.values = input.values;
  }
  if (input.deprecatedValues !== undefined) {
    constraint.deprecatedValues = input.deprecatedValues;
  }
  if (input.documentedValues !== undefined) {
    constraint.documentedValues = input.documentedValues;
  }
  if (input.default !== undefined) {
    constraint.default = input.default;
  }
  // Only a set flag is kept: `required: false` and absence mean the same,
  // and one normal form keeps registered and generated entries comparable.
  if (input.required === true) {
    constraint.required = true;
  }
  if (input.minimum !== undefined) {
    constraint.minimum = input.minimum;
  }
  if (input.maximum !== undefined) {
    constraint.maximum = input.maximum;
  }
  if (input.format !== undefined) {
    constraint.format = input.format;
  }
  // Like `required`, only a set flag is kept (spec 037).
  if (input.allowEmpty === true) {
    constraint.allowEmpty = true;
  }
  return constraint;
}

function normalizeScalarDetailField(
  field: z.infer<typeof scalarDetailFieldSchema>,
): ScalarDetailField {
  const { type, optional, maxLength, maxItems, values } = field;
  return {
    type,
    ...(optional === true ? { optional } : {}),
    ...(maxLength === undefined ? {} : { maxLength }),
    ...(maxItems === undefined ? {} : { maxItems }),
    ...(values === undefined ? {} : { values }),
  };
}

type ParsedDetailField = NonNullable<ParsedEntry['actionDetails']>[string][string];

function normalizeDetailField(field: ParsedDetailField): ActionDetailField {
  if (field.type === 'filter-state') {
    return { type: field.type, ...(field.optional === true ? { optional: true } : {}) };
  }
  if (field.type !== 'object') return normalizeScalarDetailField(field);
  return {
    type: field.type,
    ...(field.optional === true ? { optional: true } : {}),
    ...(field.nullable === true ? { nullable: true } : {}),
    fields: sortedRecord(
      Object.entries(field.fields).map(([name, child]) => [
        name,
        normalizeScalarDetailField(child),
      ]),
    ),
  };
}

function normalizeEntry(input: ParsedEntry): CatalogEntry {
  return {
    ...(input.actionDetails === undefined
      ? {}
      : {
          actionDetails: sortedRecord(
            Object.entries(input.actionDetails).map(([event, fields]) => [
              event,
              sortedRecord(
                Object.entries(fields).map(([name, field]) => [name, normalizeDetailField(field)]),
              ),
            ]),
          ),
        }),
    ...(input.activationEvent === undefined ? {} : { activationEvent: input.activationEvent }),
    description: input.description,
    events: sortedRecord(Object.entries(input.events)),
    ...(input.guidanceProps === undefined ? {} : { guidanceProps: input.guidanceProps }),
    props: sortedRecord(
      Object.entries(input.props).map(
        ([name, constraint]) => [name, normalizeConstraint(constraint)] as const,
      ),
    ),
    slots: sortedRecord(Object.entries(input.slots)),
    tag: input.tag,
    whenNotToUse: input.whenNotToUse,
    whenToUse: input.whenToUse,
    ...(input.propGuidance === undefined ? {} : { propGuidance: input.propGuidance }),
  };
}

function readBaseCatalog(
  input: unknown,
  issues: RegistrationIssue[],
  path: string,
): Catalog | undefined {
  // Read only from the purity-wall clone, including the version and
  // component map. A supplied catalog can contain getters or a proxy.
  const snapshot = toPlainData(input, EXTEND_MAX_BYTES, {
    root: path,
    surface: path === 'options.extend' ? 'an extended catalog' : 'a catalog snapshot',
  });
  if (snapshot.issues.length > 0) {
    issues.push(...snapshot.issues.map(toRegistrationIssue));
    return undefined;
  }
  const { data } = snapshot;
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    issues.push({ code: 'malformed-definition', message: `${path} is not a catalog value`, path });
    return undefined;
  }

  const version = 'catalogSchemaVersion' in data ? data.catalogSchemaVersion : undefined;
  if (
    typeof version !== 'string' ||
    !isCompatibleSchemaVersion(version, catalogStructure.catalogSchemaVersion)
  ) {
    issues.push({
      code: 'unsupported-version',
      message: `extended catalog declares schema version "${String(version)}"; this registration supports "${catalogStructure.catalogSchemaVersion}"`,
      path: `${path}.catalogSchemaVersion`,
      value: typeof version === 'string' ? version : undefined,
    });
    return undefined;
  }
  const componentPath = `${path}.components`;
  const parsed = baseSchema.safeParse('components' in data ? data.components : undefined);
  if (!parsed.success) {
    issues.push(...baseSchemaIssues(parsed.error, componentPath));
    return undefined;
  }
  const restricted = 'restricted' in data && data.restricted === true;
  const components: Record<string, CatalogEntry> = {};
  for (const [key, entry] of Object.entries(parsed.data)) {
    checkEntry(key, entry, issues, componentPath, restricted);
    components[key] = normalizeEntry(entry);
  }
  const elementsVersion = 'elementsVersion' in data ? data.elementsVersion : undefined;
  return {
    catalogSchemaVersion: version,
    components,
    ...(typeof elementsVersion === 'string' ? { elementsVersion } : {}),
    ...(restricted ? { restricted: true } : {}),
  };
}

function checkChartContract(
  chart: CatalogEntry | undefined,
  root: string,
  issues: RegistrationIssue[],
): boolean {
  if (!chart) return false;
  const effective = chartPlotContracts(chart.props);
  const stock = chartPlotContracts();
  if (!effective.length) {
    const required = Object.entries(chart.props)
      .filter(([name, constraint]) => constraint.required && isChartPlotField(name))
      .map(([name]) => name);
    issues.push({
      code: 'malformed-constraint',
      path: `${root}.ki-chart.props`,
      message: `ki-chart has no plot compatible with its declared type and required fields${required.length ? ` (${required.join(', ')})` : ''}`,
    });
    return false;
  }
  return (
    effective.length < stock.length ||
    stock.some(([, { required, optional }]) =>
      [...Object.keys(required), ...Object.keys(optional)].some(
        (name) => !Object.hasOwn(chart.props, name),
      ),
    )
  );
}

/** Validates and freezes a serialized catalog using the catalog registration rules. */
export function restoreCatalog(input: unknown): CatalogCreationResult {
  const issues: RegistrationIssue[] = [];
  const catalog = readBaseCatalog(input, issues, 'catalog');
  if (catalog === undefined || issues.length > 0) return { issues, ok: false };
  const chartRestricted = checkChartContract(
    catalog.components['ki-chart'],
    'catalog.components',
    issues,
  );
  if (issues.length > 0) return { issues, ok: false };
  // The snapshot includes contract data without root-level emitter provenance.
  return {
    catalog: freezeCatalog(chartRestricted ? { ...catalog, restricted: true } : catalog, false),
    issues: [],
    ok: true,
  };
}

/**
 * Creates an immutable catalog from a data-only definition (S1), optionally
 * extending a base catalog (S2). The definition is untrusted: it crosses
 * the purity wall (forbidden keys, non-data values, accessors, cycles,
 * byte/depth budgets) and a strict schema; every rejection names its
 * offender (S4–S9). The result is deeply frozen (S10) and interchangeable
 * with the built-in catalog at every boundary that accepts a `catalog`
 * option. Never throws on bad input.
 */
export function createCatalog(
  definition: unknown,
  options: CatalogCreationOptions = {},
): CatalogCreationResult {
  const wall = toPlainData(definition, VALIDATION_MAX_BYTES, {
    root: 'definition',
    surface: 'a catalog definition',
  });
  if (wall.issues.length > 0) {
    return { issues: wall.issues.map(toRegistrationIssue), ok: false };
  }
  const parsed = definitionSchema.safeParse(wall.data);
  if (!parsed.success) {
    return { issues: schemaIssues(parsed.error), ok: false };
  }

  const issues: RegistrationIssue[] = [];
  const entries = Object.entries(parsed.data.components);
  if (entries.length === 0) {
    issues.push({
      code: 'empty-definition',
      message: 'a catalog definition must declare at least one component',
      path: 'definition.components',
    });
  }
  for (const [key, entry] of entries) {
    checkEntry(key, entry, issues);
  }

  const base = options.extend;
  const capturedBase = base === undefined ? undefined : captureCatalogBase(base);
  const inherited =
    capturedBase === undefined
      ? undefined
      : readBaseCatalog(capturedBase.data, issues, 'options.extend');
  if (inherited !== undefined) {
    for (const [key] of entries) {
      if (Object.hasOwn(inherited.components, key)) {
        issues.push({
          code: 'collision',
          message: `tag "${key}" collides with an entry of the extended catalog`,
          path: `definition.components.${key}`,
          value: key,
        });
      }
    }
  }
  if (issues.length > 0) {
    return { issues, ok: false };
  }

  const components: Record<string, CatalogEntry> = { ...inherited?.components };
  for (const [key, entry] of Object.entries(parsed.data.components)) {
    components[key] = normalizeEntry({
      ...entry,
      guidanceProps: [...new Set([...(entry.guidanceProps ?? []), ...Object.keys(entry.props)])],
    });
  }

  const chartRoot =
    inherited && !Object.hasOwn(parsed.data.components, 'ki-chart')
      ? 'options.extend.components'
      : 'definition.components';
  const chartRestricted = checkChartContract(components['ki-chart'], chartRoot, issues);
  if (issues.length > 0) return { issues, ok: false };
  const catalog: Catalog = {
    catalogSchemaVersion: catalogStructure.catalogSchemaVersion,
    components: sortedRecord(Object.entries(components)),
    ...(inherited?.elementsVersion === undefined
      ? {}
      : { elementsVersion: inherited.elementsVersion }),
    ...(chartRestricted || inherited?.restricted === true ? { restricted: true } : {}),
  };
  // Extending plain data validates its shape. Only a known base can establish
  // whether the inherited contract was narrowed before registration.
  const rootEligible = capturedBase?.rootEligible ?? true;
  return { catalog: freezeCatalog(catalog, rootEligible), issues: [], ok: true };
}
