/* eslint-disable @nx/enforce-module-boundaries -- Bundled with the workspace SVG storyboard runtime. */
import type { SceneSpec } from '../../../animation/src/contracts/scene-definition.js';
import { inspectSceneTextFit } from '../../../animation/src/storyboard/scene-fit.js';
import { sceneDefinitions, storyboardThemes } from '../generated/scene-tools.js';

/** The binary already bundles these builders and fonts for SVG storyboard export. */
export function fitLayout(
  spec: SceneSpec<unknown>,
  describe = false,
  locale?: string,
): ReturnType<typeof inspectSceneTextFit> {
  const definition = sceneDefinitions[spec.type];
  if (!definition) throw new Error('Missing built-in scene definition');
  return inspectSceneTextFit(definition, spec, storyboardThemes.onmars.light, describe, locale);
}
