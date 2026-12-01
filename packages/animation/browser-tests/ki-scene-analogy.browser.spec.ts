// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-analogy.js';
import { definition } from '../src/scenes/analogy.js';
import input from './fixtures/references/analogy/three-pairs/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, pairs: input.data.pairs.slice(0, 2) },
    input.data,
    {
      ...input.data,
      pairs: Array.from({ length: 6 }, () => ({
        concept: 'Concept '.repeat(7),
        everyday: 'Example '.repeat(7),
        note: 'Explanation '.repeat(5),
      })),
    },
  ],
  invalid: {
    ...input.data,
    pairs: Array.from({ length: 7 }, () => ({ concept: 1, everyday: 'Fridge' })),
    extra: true,
  },
  ids: ['S13', 'S14', 'S15', 'S16', 'S17', 'S18'],
  cues: ['hl', 'c0', 'c1', 'c2'],
  themePart: 'l0',
  themeTarget: 'rect',
});

compareIdeaReference(input, 'three-pairs', [
  [
    { part: 'hl', kind: 'text', geometry: ['x', 'y'] },
    { part: 'hr', kind: 'text', geometry: ['x', 'y'] },
    { part: 'l0', referencePart: 'L0', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
  ],
  [
    { part: 'l0', referencePart: 'L0', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'r0', referencePart: 'R0', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'c0', kind: 'path', geometry: ['d'] },
  ],
  [
    { part: 'l1', referencePart: 'L1', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'r1', referencePart: 'R1', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'c1', kind: 'path', geometry: ['d'] },
  ],
  [
    { part: 'l2', referencePart: 'L2', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'r2', referencePart: 'R2', kind: 'rect', geometry: ['x', 'y', 'width', 'height'] },
    { part: 'c2', kind: 'path', geometry: ['d'] },
  ],
]);
