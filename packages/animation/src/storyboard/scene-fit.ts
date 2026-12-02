import type { SceneField, SceneSpec } from '../contracts/scene-definition.js';
import {
  sceneTextFit,
  type SceneTextCapacity,
  type SceneTextFitWarning,
} from '../contracts/scene-text-fit.js';
import type { SceneDefinition } from '../engine/stage.js';
import { stepEnd } from '../player/player-clock.js';
import { createStoryboardStage } from './render.js';

function exampleFields(field: SceneField, value: unknown): unknown {
  if (field.kind === 'list' && Array.isArray(value))
    return value.map((item: unknown) => exampleFields(field.item, item));
  if (field.kind === 'object' && typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(field.fields).flatMap(([key, child]) => {
        const input = Object.getOwnPropertyDescriptor(value, key)?.value as unknown;
        const example = exampleFields(child, input);
        return example === undefined ? [] : [[key, example]];
      }),
    );
  }
  // An optional text slot can be absent or empty in an example. Fill it
  // only for describing capacity, using the same Stage options as playback.
  if (field.kind === 'text' && !field.enum && !field.pattern && !field.template) {
    if (value === undefined || value === '') return 'Example';
  }
  return value;
}

/** Inspect the same authored SVG slots used by the storyboard renderer. */
export function inspectSceneTextFit(
  definition: SceneDefinition<unknown>,
  spec: SceneSpec<unknown>,
  theme: Readonly<Record<string, string>>,
  includeAll = false,
  locale = 'en',
): { warnings: SceneTextFitWarning[]; capacities: Record<string, SceneTextCapacity> } {
  const data = includeAll
    ? exampleFields({ kind: 'object', fields: definition.descriptor.fields }, spec.data)
    : spec.data;
  const report = sceneTextFit(definition.descriptor, data);
  const build = createStoryboardStage(
    definition,
    { ...spec, data },
    theme,
    { locale },
    {
      includeAll,
      report: report.report,
    },
  );
  const { stage } = build('');
  stage.steps.forEach((_, index) => {
    stage.render(stepEnd(stage, index));
  });
  stage.dispose();
  return { warnings: [...report.warnings.values()], capacities: report.capacities };
}
