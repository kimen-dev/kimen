import { scenes } from './generated/scenes/index.js';
import type { SceneDescriptor } from './generated/scenes/scene-definition.js';
import { sceneIssueText, validateScene } from './generated/scenes/scene-validation.js';
import { catalogData } from './generated/catalog.js';
import { deepFreeze } from './register.js';
import type { Catalog, CatalogEntry } from './validate.js';

export type {
  Schedule,
  SceneDescriptor,
  SceneField,
  SceneFields,
  SceneRule,
  Step,
} from './generated/scenes/scene-definition.js';

/** Scene authoring guidance and the standalone content schema. */
export interface SceneCatalogEntry {
  readonly descriptor: SceneDescriptor;
  readonly schema: Readonly<Record<string, unknown>>;
}

export const sceneCatalog: Readonly<Record<string, SceneCatalogEntry>> = deepFreeze(
  Object.fromEntries(
    scenes.map(({ descriptor, schema }) => [descriptor.id, { descriptor, schema }]),
  ),
);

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
export const animationCatalog: Catalog = deepFreeze({
  ...catalogData,
  components: {
    ...catalogData.components,
    ...Object.fromEntries(scenes.map((scene) => [scene.entry.tag, sceneEntry(scene)])),
  },
});

/** Validate a standalone scene and report human-readable paths. */
export function validateSceneSpec(input: unknown): {
  readonly ok: boolean;
  readonly errors: readonly string[];
} {
  let payload = input;
  if (typeof input === 'string') {
    if (input.length > 65_536 || new TextEncoder().encode(input).length > 65_536) {
      return { ok: false, errors: ['spec is larger than 65536 UTF-8 bytes'] };
    }
    try {
      payload = JSON.parse(input) as unknown;
    } catch {
      return { ok: false, errors: ['spec must be valid JSON'] };
    }
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return { ok: false, errors: ['spec must be an object'] };
  }
  const type: unknown = Object.getOwnPropertyDescriptor(payload, 'type')?.value;
  if (typeof type !== 'string' || !Object.hasOwn(sceneCatalog, type)) {
    return {
      ok: false,
      errors: [
        `unknown type ${typeof type === 'string' ? JSON.stringify(type) : 'in scene spec'}. Expected one of: ${Object.keys(sceneCatalog).join(', ')}`,
      ],
    };
  }
  const scene = sceneCatalog[type];
  if (!scene) throw new Error('Missing Animation catalog entry');
  const result = validateScene(scene.descriptor, payload);
  return { ok: result.ok, errors: result.issues.map(sceneIssueText) };
}
