// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-code-morph.js';
import { example } from '../src/components/ki-scene-code-morph/gallery.js';
import { definition } from '../src/scenes/code-morph.js';
import { inside, runCodeAiSceneTests, separates } from './code-ai-scene-fixture.js';

const repeated = (count: number) =>
  Array.from({ length: count }, (_, i) => `W${String(i)}${'W'.repeat(58)}`);

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [2, 6].flatMap((tokens) =>
    [2, 6].map((added) => ({
      ...example.data,
      tokens: repeated(tokens),
      added: repeated(added),
    })),
  ),
  checkFrame(frame, data, step) {
    const panel = frame.box('pn');
    const original = data.tokens.map((_, index) => frame.text(String.fromCharCode(97 + index)));
    const added = data.added.flatMap((_, index) => {
      const id = `n${String(index + 1)}`;
      if (step >= 2) return [frame.text(id)];
      frame.hidden(id);
      return [];
    });
    const fragments = [...original, ...added];
    for (const bounds of fragments) inside(bounds, panel);
    // The sample fragments share rows as one snippet and can touch at character boundaries.
    if (data.tokens.length !== 5) separates(fragments);
  },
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
