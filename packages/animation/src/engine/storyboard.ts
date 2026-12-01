import { sceneSchedule } from '../contracts/scene-definition.js';
import { stepEnd } from '../contracts/step-end.js';
import type { SceneDefinition } from './stage.js';

/** An authored time and its visible narration in a static storyboard. */
export interface StoryboardFrame {
  readonly time: number;
  readonly say: string;
}

/** Sample every step end for a scene with validated data and narration. */
export function storyboardFrames<Data>(
  definition: SceneDefinition<Data>,
  data: Data,
  say: readonly string[],
): readonly StoryboardFrame[] {
  const schedule = sceneSchedule(definition.descriptor, data);
  return schedule.steps.map(([, example], index) => ({
    time: stepEnd(schedule, index),
    say: say[index] ?? example,
  }));
}
