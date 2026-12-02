import { validateExplainerSpec } from '../contracts/explainer-validation.js';
import { isRecord, readSceneInput, sceneIssueText } from '../contracts/scene-validation.js';
import type { SceneDefinition } from '../engine/stage.js';
import { sceneLoaders } from '../scene-loaders.js';
import type { PreparedPiece } from './scene-player.js';

const loaders: Readonly<Record<string, () => Promise<{ definition: unknown }>>> = sceneLoaders;

export async function prepareExplainer(
  raw: string,
  resolveLocale: (requested?: string) => string,
): Promise<PreparedPiece<unknown> | readonly string[]> {
  const parsed = readSceneInput(raw);
  if (!parsed.ok) return parsed.issues.map(sceneIssueText);
  const entries = parsed.value['scenes'];
  const types = new Set<string>();
  if (Array.isArray(entries)) {
    for (const entry of entries as unknown[]) {
      const type = isRecord(entry) ? entry['type'] : undefined;
      if (typeof type === 'string' && Object.hasOwn(loaders, type)) types.add(type);
    }
  }
  const definitions = new Map(
    await Promise.all(
      [...types].map(async (type) => {
        const module = await loaders[type]?.();
        // The registry contains trusted package definitions. Validation checks each
        // payload with the same definition before passing it to the typed builder.
        return [type, module?.definition as SceneDefinition<unknown>] as const;
      }),
    ),
  );
  const requested = parsed.value['locale'];
  const locale = resolveLocale(typeof requested === 'string' ? requested : undefined);
  const result = validateExplainerSpec(
    [...definitions.values()].map(({ descriptor }) => descriptor),
    parsed.value,
    locale,
  );
  if (!result.ok) return result.errors;
  return {
    title: result.value.title,
    locale,
    scenes: result.value.scenes.map((scene) => {
      const definition = definitions.get(scene.type);
      if (!definition) throw new Error('Missing built-in scene definition');
      return { definition, scene };
    }),
  };
}
