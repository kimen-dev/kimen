import { entry as explainer, schema as explainerSchema } from './generated/scenes/explainer.js';
import {
  type ExplainerValidation,
  validateExplainerSpec as validatePiece,
} from './generated/scenes/explainer-validation.js';
import { descriptors, scenes } from './generated/scenes/index.js';
import type { SceneDescriptor } from './generated/scenes/scene-definition.js';
import {
  readSceneInput,
  sceneIssueText,
  validateScene,
  validateSceneData,
} from './generated/scenes/scene-validation.js';
import { catalogData } from './generated/catalog.js';
import { deepFreeze } from './register.js';
import type { Catalog, CatalogEntry } from './validate.js';

export type {
  ExplainerScene,
  ExplainerSpec,
  ExplainerValidation,
} from './generated/scenes/explainer-validation.js';
export type { SceneIssue } from './generated/scenes/scene-validation.js';
export { explainerSchema };

/** Validate a piece against the opted-in scene contracts. */
export function validateExplainerSpec(input: unknown): ExplainerValidation {
  return validatePiece(descriptors, input);
}

export type {
  Schedule,
  SceneDescriptor,
  SceneField,
  SceneFields,
  SceneRule,
  SceneSpec,
  Step,
} from './generated/scenes/scene-definition.js';

/** Scene authoring guidance and the standalone content schema. */
export interface SceneCatalogEntry {
  readonly descriptor: SceneDescriptor;
  readonly schema: Readonly<Record<string, unknown>>;
}

export const sceneCatalog: Readonly<Record<string, SceneCatalogEntry>> = /* @__PURE__ */ (() =>
  deepFreeze(
    Object.fromEntries(
      scenes.map(({ descriptor, schema }) => [descriptor.id, { descriptor, schema }]),
    ),
  ))();

function sceneEntry(scene: {
  descriptor: SceneDescriptor;
  schema: Readonly<Record<string, unknown>>;
  entry: CatalogEntry;
}): CatalogEntry {
  const { descriptor, schema, entry } = scene;
  return {
    ...entry,
    props: {
      ...entry.props,
      spec: {
        type: 'string',
        required: true,
        description: entry.props['spec']?.description ?? 'Serialized scene spec.',
        scene: { schema, issues: (value) => validateScene(descriptor, value).issues },
      },
    },
  };
}

/** Base catalog plus the opt-in Animation components. Register the scene elements first. */
export const animationCatalog: Catalog = /* @__PURE__ */ (() =>
  deepFreeze({
    ...catalogData,
    components: {
      ...catalogData.components,
      ...(explainer
        ? {
            [explainer.tag]: {
              ...explainer,
              props: {
                ...explainer.props,
                spec: {
                  type: 'string',
                  required: true,
                  description: explainer.props['spec']?.description ?? 'Serialized explainer spec.',
                  scene: {
                    schema: explainerSchema,
                    issues: (value: string) => validateExplainerSpec(value).issues,
                  },
                },
              },
            },
          }
        : {}),
      ...Object.fromEntries(scenes.map((scene) => [scene.entry.tag, sceneEntry(scene)])),
    },
  }))();

/** Validate a standalone scene and report human-readable paths. */
export function validateSceneSpec(input: unknown): {
  readonly ok: boolean;
  readonly errors: readonly string[];
} {
  const parsed = readSceneInput(input);
  if (!parsed.ok) return { ok: false, errors: parsed.issues.map(sceneIssueText) };
  const payload = parsed.value;
  const type = Object.hasOwn(payload, 'type') ? payload['type'] : undefined;
  if (typeof type !== 'string' || !Object.hasOwn(sceneCatalog, type)) {
    const example =
      typeof type !== 'string'
        ? 'in scene spec'
        : JSON.stringify(type.length > 48 ? `${type.slice(0, 48)}…` : type);
    return {
      ok: false,
      errors: [`unknown type ${example}. Expected one of: ${Object.keys(sceneCatalog).join(', ')}`],
    };
  }
  const scene = sceneCatalog[type];
  if (!scene) throw new Error('Missing Animation catalog entry');
  const result = validateSceneData(scene.descriptor, payload);
  return { ok: result.ok, errors: result.issues.map(sceneIssueText) };
}
