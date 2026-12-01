// @spec:271-scenes-ideas
import { defineCustomElement } from '../dist/components/ki-scene-key-phrase.js';
import { definition } from '../src/scenes/key-phrase.js';
import input from './fixtures/references/key-phrase/phrase/spec.json';
import { runIdeaTests } from './ideas-fixture.js';
import { compareIdeaReference } from './ideas-reference.js';

runIdeaTests({
  descriptor: definition.descriptor,
  define: defineCustomElement,
  input,
  variants: [
    { ...input.data, phrase: 'A '.repeat(28) + 'word', keyword: 28 },
    input.data,
    { ...input.data, phrase: 'مقارنة الأغذية', keyword: 1 },
  ],
  invalid: { ...input.data, keyword: 12, extra: true },
  ids: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
  cues: ['ph', 'ul', 'src'],
  themePart: 'ph',
  themeTarget: 'text',
});

compareIdeaReference(input, 'phrase', [
  [{ part: 'ph', kind: 'text', geometry: ['x', 'y'] }],
  [{ part: 'ph', kind: 'text', geometry: ['x', 'y'] }],
  [
    { part: 'ph', kind: 'text', geometry: ['x', 'y'] },
    { part: 'src', kind: 'text', geometry: ['x', 'y'] },
  ],
]);
