// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-term.js';
import { definition } from '../src/scenes/term.js';
import input from './fixtures/references/term/three-examples/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, examples: ['dog', 'cat'], points: ['dog', 'cat'] },
    input.data,
    {
      ...input.data,
      examples: Array<string>(6).fill('Wide example '.repeat(4)),
      points: Array<string>(6).fill('Wide point '.repeat(5)),
    },
  ],
  invalid: { ...input.data, definition: ['A line'], points: ['dog', 'cat'] },
  ids: ['S7', 'S8', 'S9', 'S10', 'S11', 'S12'],
  cues: ['t', 'd2', 'v0', 'pl0'],
  themePart: 't',
  themeTarget: 'text',
});

compareIdeaReference(input, 'three-examples', [
  [
    { part: 't', kind: 'text', geometry: ['x', 'y'] },
    { part: 'note', kind: 'text', geometry: ['x', 'y'] },
  ],
  [
    { part: 't', kind: 'text', geometry: ['x', 'y'] },
    { part: 'd1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'd2', kind: 'text', geometry: ['x', 'y'] },
  ],
  [
    { part: 'v0', kind: 'text', geometry: ['x', 'y'] },
    { part: 'v1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'v2', kind: 'text', geometry: ['x', 'y'] },
  ],
  [
    { part: 'pl0', kind: 'text', geometry: ['x', 'y'] },
    { part: 'pl1', kind: 'text', geometry: ['x', 'y'] },
    { part: 'pl2', kind: 'text', geometry: ['x', 'y'] },
    { part: 'ck', kind: 'text', geometry: ['x', 'y'] },
    { part: 'lk', kind: 'text', geometry: ['x', 'y'] },
  ],
]);
