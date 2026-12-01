// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-myth-fact.js';
import { definition } from '../src/scenes/myth-fact.js';
import input from './fixtures/references/myth-fact/two-lines/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, mythText: ['A belief', 'goes here.'] },
    input.data,
    { ...input.data, factText: ['W'.repeat(60), '界'.repeat(60)] },
  ],
  invalid: { ...input.data, mythText: ['A belief'], factText: ['One', 'Two', 'Three'] },
  ids: ['S25', 'S26', 'S27', 'S28', 'S29', 'S30'],
  cues: ['m1', 'm1-strike', 'r1'],
  themePart: 'm',
  themeTarget: 'rect',
});

compareIdeaReference(input, 'two-lines', [
  [
    { part: 'm', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'm1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'm2', kind: 'text', geometry: ['x', 'y'] },
  ],
  [
    { part: 'm1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'm2', kind: 'text', geometry: ['x', 'y'] },
  ],
  [
    { part: 'r', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'r1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'r2', kind: 'text', geometry: ['x', 'y'] },
  ],
]);
