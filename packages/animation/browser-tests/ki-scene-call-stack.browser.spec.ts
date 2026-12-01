// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-call-stack.js';
import { example } from '../src/components/ki-scene-call-stack/gallery.js';
import { definition } from '../src/scenes/call-stack.js';
import { runCodeAiSceneTests } from './code-ai-scene-fixture.js';

const repeated = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String(i)}${'W'.repeat(58)}`);

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [2, 6].map((count) => ({
    ...example.data,
    code: repeated(count),
    frames: repeated(count),
    returns: repeated(count - 1),
  })),
  invalid: { ...example.data, code: ['root'], returns: ['1'] },
  errors: [
    'data.code needs 2 to 6 items (got 1)',
    'data.returns needs one return per non-root frame',
  ],
  landmarks: ['f1', 'f3', 'f2', 'res'],
  theme: ['f0', 'f1', 'node'],
  titles: [
    'S13 plays every caption and completes its sequence',
    'S14 fits the minimum and maximum inputs at the held frames',
    'S15 clears invalid replacements and reports all issues',
    'S16 exposes the scene name, live captions, and held steps',
    'S17 advances with Space and keeps visible focus',
    'S18 changes only the overridden part',
  ],
});
