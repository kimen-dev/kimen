// @spec:265-scenes-things
import { defineCustomElement } from '../dist/components/ki-scene-cutaway.js';
import profile from './fixtures/references/cutaway/four-entries/profile.json';
import input from './fixtures/references/cutaway/four-entries/spec.json';
import { runThingsTests } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: {
    ...input,
    data: {
      ...input.data,
      outside: long,
      face: long,
      side: long,
      inner: Array<string>(n).fill(long),
    },
  },
  time: 8.999,
  selector: '[part="srt"], [part="btt"], [part="slt"], [part^="inner"], [part="slv"]',
  count: n,
}));

runThingsTests({
  tag: 'ki-scene-cutaway',
  name: 'Cutaway',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/cutaway/four-entries/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S13', 'S14', 'S15', 'S16', 'S17', 'S18'],
  invalid: { outside: 'Object', face: 7, inner: ['Only one'], side: [] },
  diagnostics: [
    'data.face must be text',
    'data.inner needs 2 to 6 items (got 1)',
    'data.side must be text',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 0, part: 'tag', other: 'facet', token: '--ki-scene-ink-muted', target: 'text' },
  reference: [
    { part: 'shell', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'face', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'sr', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'bt', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'sl', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'st', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'tag', kind: 'text', keys: ['x', 'y'] },
    { part: 'facet', kind: 'text', keys: ['x', 'y'] },
    { part: 'srt', kind: 'text', keys: ['x', 'y'] },
    { part: 'btt', kind: 'text', keys: ['x', 'y'] },
    { part: 'slt', kind: 'text', keys: ['x', 'y'] },
    { part: 'slv', kind: 'text', keys: ['x', 'y'] },
  ],
});
