// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-code-morph.js';
import { example } from '../src/components/ki-scene-code-morph/gallery.js';
import { definition } from '../src/scenes/code-morph.js';
import { runCodeAiSceneTests } from './code-ai-scene-fixture.js';

const repeated = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String(i)}${'W'.repeat(58)}`);

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [2, 6].map((count) => ({
    ...example.data,
    tokens: repeated(count),
    added: repeated(count),
  })),
  invalid: { ...example.data, tokens: ['one'], added: repeated(7) },
  errors: ['data.tokens needs 2 to 6 items (got 1)', 'data.added needs 2 to 6 items (got 7)'],
  landmarks: ['ta', 'tb', 'n1', 'tb'],
  theme: ['ta', 'pn', 'node-muted'],
  titles: [
    'S1 plays every caption and completes its sequence',
    'S2 fits the minimum and maximum inputs at the held frames',
    'S3 clears invalid replacements and reports all issues',
    'S4 exposes the scene name, live captions, and held steps',
    'S5 advances with Space and keeps visible focus',
    'S6 changes only the overridden part',
  ],
});
