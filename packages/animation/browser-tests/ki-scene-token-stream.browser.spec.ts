// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-token-stream.js';
import { example } from '../src/components/ki-scene-token-stream/gallery.js';
import { definition } from '../src/scenes/token-stream.js';
import { runCodeAiSceneTests } from './code-ai-scene-fixture.js';

const repeated = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String(i)}${'W'.repeat(58)}`);

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [2, 6].map((count) => {
    const candidates = repeated(count).map((token) => ({ token, p: '15%' }));
    return {
      ...example.data,
      prompt: repeated(1)[0],
      first: candidates,
      second: candidates,
      picked: [candidates[0]?.token, candidates.at(-1)?.token],
    };
  }),
  invalid: {
    ...example.data,
    picked: ['missing', '.'],
    first: repeated(7).map((token, i) => ({ token, p: i === 0 ? '105%' : '10%' })),
  },
  errors: [
    'data.first needs 2 to 6 items (got 7)',
    'data.first[0].p must be a percentage from 0% to 100%',
    'data.picked[0] must occur in the first candidate list',
  ],
  landmarks: ['pr', 'al0', 'w1', 'w2'],
  theme: ['ab0', 'ab1', 'mark'],
  titles: [
    'S25 plays every caption and completes its sequence',
    'S26 fits the minimum and maximum inputs at the held frames',
    'S27 clears invalid replacements and reports all issues',
    'S28 exposes the scene name, live captions, and held steps',
    'S29 advances with Space and keeps visible focus',
    'S30 changes only the overridden part',
  ],
});
