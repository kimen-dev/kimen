import type { SceneDefinition } from '../engine/stage.js';

type Data = Record<string, never>;

export const definition: SceneDefinition<Data> = {
  descriptor: {
    id: 'custom',
    name: 'Custom scene',
    family: 'custom',
    question: 'What does the application’s own scene explain?',
    use: 'To play a scene registered by the browser application.',
    avoid: 'For guarded scenes selected from the core catalog.',
    fields: {},
    parts: [],
    schedule: { profile: { duration: 1, steps: [[0, 'A custom scene.']] } },
  },
  build() {
    // This descriptor only documents the player shell. The registry supplies the builder.
  },
};
