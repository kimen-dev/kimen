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
  beats: () => [
    ['m', 'm1', 'm2'],
    ['m', 'm1', 'm2', 'm1-strike', 'm2-strike'],
    ['m', 'm1', 'm2', 'm1-strike', 'm2-strike', 'r', 'r1', 'r2'],
  ],
  themePart: 'm',
  themeTarget: 'rect',
});

compareIdeaReference(input, 'two-lines');
