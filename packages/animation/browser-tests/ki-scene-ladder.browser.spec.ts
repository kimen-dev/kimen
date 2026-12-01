// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-ladder.js';
import { definition } from '../src/scenes/ladder.js';
import input from './fixtures/references/ladder/three-rungs/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, case: '1' },
    input.data,
    { ...input.data, rungs: Array<string>(3).fill('W'.repeat(60)) },
  ],
  invalid: { ...input.data, rungs: ['Rule', 'Many cases'], rule: 4 },
  ids: ['S31', 'S32', 'S33', 'S34', 'S35', 'S36'],
  cues: ['onet', 'v0', 'pt', 'co'],
  themePart: 'rt0',
  themeTarget: 'text',
});

compareIdeaReference(input, 'three-rungs', [
  [
    { part: 'rt2', kind: 'text', geometry: ['x', 'y'] },
    { part: 'onet', kind: 'text', geometry: ['x', 'y'] },
  ],
  [{ part: 'rt1', kind: 'text', geometry: ['x', 'y'] }],
  [
    { part: 'rt0', kind: 'text', geometry: ['x', 'y'] },
    { part: 'pt', kind: 'text', geometry: ['x', 'y'] },
    { part: 'p', kind: 'path', geometry: ['d'] },
  ],
  [{ part: 'co', kind: 'text', geometry: ['x', 'y'] }],
]);
