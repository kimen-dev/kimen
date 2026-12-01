// @spec:272-scenes-code-ai
import { defineCustomElement } from '../dist/components/ki-scene-sorting.js';
import { example } from '../src/components/ki-scene-sorting/gallery.js';
import { definition } from '../src/scenes/sorting.js';
import { runCodeAiSceneTests } from './code-ai-scene-fixture.js';

runCodeAiSceneTests({
  define: defineCustomElement,
  descriptor: definition.descriptor,
  example,
  boundaries: [
    { values: ['-1.1', '2'] },
    { values: ['-7', '16.1234', '-20', '0', '77', '1', '77'] },
  ],
  invalid: { values: ['x', '2', '3', '4', '5', '6', '7', '8'] },
  errors: ['data.values needs 2 to 7 items (got 8)', 'data.values[0] must be a decimal number'],
  landmarks: ['b0', 's5', 's3', 's4', 's2'],
  theme: ['b0', 'b1', 'mark'],
  titles: [
    'S19 plays every caption and completes its sequence',
    'S20 fits the minimum and maximum inputs at the held frames',
    'S21 clears invalid replacements and reports all issues',
    'S22 exposes the scene name, live captions, and held steps',
    'S23 advances with Space and keeps visible focus',
    'S24 changes only the overridden part',
  ],
});
