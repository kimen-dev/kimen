// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-checklist.js';
import { definition } from '../src/scenes/checklist.js';
import input from './fixtures/references/checklist/four-items/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, items: input.data.items.slice(0, 2) },
    input.data,
    { ...input.data, items: Array<string>(6).fill('W'.repeat(60)) },
  ],
  invalid: { ...input.data, items: [7, ...Array<string>(6).fill('Item')], extra: true },
  ids: ['S37', 'S38', 'S39', 'S40', 'S41', 'S42'],
  cues: ['h', 'k0', 'k1', 'k2', 'k3'],
  themePart: 'h',
  themeTarget: 'text',
});

compareIdeaReference(input, 'four-items', [
  [{ part: 'h', kind: 'text', geometry: ['x', 'y'] }],
  [
    { part: 't0', kind: 'text', geometry: ['x', 'y'] },
    { part: 'k0', kind: 'path', geometry: ['d'] },
  ],
  [
    { part: 't1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'k1', kind: 'path', geometry: ['d'] },
  ],
  [
    { part: 't2', kind: 'text', geometry: ['x', 'y'] },
    { part: 'k2', kind: 'path', geometry: ['d'] },
  ],
  [
    { part: 't3', kind: 'text', geometry: ['x', 'y'] },
    { part: 'k3', kind: 'path', geometry: ['d'] },
  ],
]);
