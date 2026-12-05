/**
 * Kimen neutral runtime catalog (spec 027, Art. VIII): the machine-readable
 * schema of what agents may emit — every published custom element with typed
 * props, slots and usage guidance, generated from the committed Custom
 * Elements Manifest (Art. I) — plus the validation entry point that accepts
 * or rejects agent-emitted UI specs at the GenUI boundary.
 *
 * The surface is protocol-neutral by contract (FR-009): no A2UI, MCP Apps,
 * AG-UI or json-render vocabulary; protocol churn belongs to the disposable
 * adapters built on top (specs 029/030). The guarded renderer (spec 028)
 * renders untrusted specs into the DOM through this same catalog.
 */
import { catalogStructure } from './generated/catalog-structure.js';
import type { CatalogEntry, ValidationIssue } from './validate.js';
import { deepFreeze, toPlainData } from './validate.js';

/** Looks up a built-in component's structural contract without loading authoring guidance. */
export function getCatalogEntry(tag: string): CatalogEntry | undefined {
  return Object.hasOwn(catalogStructure.components, tag)
    ? deepFreeze(catalogStructure.components[tag])
    : undefined;
}

/** Applies the spec purity wall to a data envelope before a protocol adapter reads it. */
export function snapshotUiData(
  input: unknown,
  maxBytes?: number,
  inertData?: Readonly<Record<string, string>>,
): { data: unknown; issues: readonly ValidationIssue[] } {
  return toPlainData(input, maxBytes, {
    root: 'spec',
    surface: 'a UI spec',
    ...(inertData === undefined ? {} : { inertData }),
  });
}

export type {
  ActionData,
  ActionDetailField,
  ActionDetails,
  ActionScalar,
  ActionScalarValue,
  ScalarDetailField,
} from './action-detail.js';
export {
  type BlockDescription,
  type BlockSummary,
  getBlock,
  listBlocks,
} from './blocks/registry.js';
export { catalogData } from './generated/catalog.js';
export {
  createLiveSurface,
  DEFAULT_LIVE_BATCH_BUDGETS,
  type LiveActionEvent,
  type LiveBatch,
  type LiveBatchBudgets,
  type LiveBatchResult,
  type LiveInsertOp,
  type LiveOp,
  type LiveRemoveOp,
  type LiveReplaceOp,
  type LiveResetOp,
  type LiveSetOp,
  type LiveSnapshot,
  type LiveSurface,
  type LiveSurfaceOptions,
  type LiveTextOp,
  preflightLiveBatch,
} from './live.js';
export { inspectCatalog, restrictCatalog } from './provenance.js';
export { contentModelViolation, NATIVE_PRIMITIVE_TAGS, textViolation } from './primitives.js';
export {
  type CatalogCreationOptions,
  type CatalogCreationResult,
  type CatalogDefinition,
  createCatalog,
  restoreCatalog,
  type RegistrationIssue,
  type RegistrationIssueCode,
} from './register.js';
export {
  type ActionEvent,
  createStreamingRenderer,
  DEFAULT_RENDER_BUDGETS,
  type PreflightOptions,
  preflightUiSpec,
  prepareUiSpec,
  type RenderBudgets,
  type RenderDiagnostic,
  type RenderOptions,
  type RenderResult,
  dialogActionEvent,
  renderUiSpec,
  selectSpecIcons,
  type StreamingRenderer,
} from './render.js';
export {
  type ActionBinding,
  type Catalog,
  type CatalogEntry,
  type CatalogPropConstraint,
  type CatalogPropGuidance,
  type CatalogSceneConstraint,
  COLLECT_MAX_ENTRIES,
  NODE_ID_GRAMMAR,
  type UiSpec,
  type UiSpecNode,
  VALIDATION_MAX_BYTES,
  VALIDATION_MAX_DEPTH,
  type ValidationContext,
  type ValidationIssue,
  type ValidationReport,
  validateCatalogProp,
  validateUiSpec,
} from './validate.js';

/**
 * The catalog document format's own version (FR-010, Art. IX), read from the
 * generated artifact so code and artifact can never disagree. The elements
 * version the catalog derives from travels in `catalogData.elementsVersion`.
 */
export const CATALOG_SCHEMA_VERSION: string = catalogStructure.catalogSchemaVersion;

export {
  chartPlotContracts,
  chartPlotProfile,
  isChartPlotField,
  chartPropSchema,
  type ChartPlotContract,
  type ChartPlotProfile,
  type ChartPropKind,
  type ChartPropShape,
} from './chart-props.js';
