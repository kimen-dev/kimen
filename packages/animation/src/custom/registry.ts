import type { SceneDefinition } from '../engine/stage.js';

// The root module and the Stencil component have separate delivery graphs.
const registryKey = Symbol.for('kimen.animation.custom-scenes');
type SceneRegistry = Map<string, SceneDefinition<unknown> | undefined>;
type SceneDocument = Document & { [registryKey]?: SceneRegistry };

export function sceneRegistry(document: SceneDocument): SceneRegistry {
  const registered = document[registryKey];
  if (registered) return registered;
  const registry: SceneRegistry = new Map();
  document[registryKey] = registry;
  return registry;
}

export function customScene(
  document: SceneDocument,
  id: string,
): SceneDefinition<unknown> | undefined {
  return document[registryKey]?.get(id);
}
