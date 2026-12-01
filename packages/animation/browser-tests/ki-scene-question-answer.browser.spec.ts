// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-question-answer.js';
import { definition } from '../src/scenes/question-answer.js';
import input from './fixtures/references/question-answer/two-lines/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, question: ['What?', 'Really?'] },
    input.data,
    { ...input.data, answer: ['W'.repeat(60), '界'.repeat(60)] },
  ],
  invalid: { ...input.data, question: ['What?'], answer: ['One', 'Two', 'Three'] },
  ids: ['S19', 'S20', 'S21', 'S22', 'S23', 'S24'],
  cues: ['f1', 'pz', 'b1'],
  themePart: 'f',
  themeTarget: 'rect',
});

compareIdeaReference(input, 'two-lines', [
  [
    { part: 'f1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'f2', kind: 'text', geometry: ['x', 'y'] },
    { part: 'f', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
  ],
  [
    { part: 'pz', kind: 'text', geometry: ['x', 'y'] },
    { part: 'bar', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
  ],
  [
    { part: 'b1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'b2', kind: 'text', geometry: ['x', 'y'] },
    { part: 'b', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
  ],
]);
