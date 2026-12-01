// @spec:265-scenes-things
import { defineCustomElement } from '../dist/components/ki-scene-stack.js';
import profile from './fixtures/references/stack/five-layers/profile.json';
import input from './fixtures/references/stack/five-layers/spec.json';
import { runThingsTests } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: {
    ...input,
    data: { layers: Array.from({ length: n }, () => ({ label: long, note: long })) },
  },
  time: 4.399,
  selector: '[part^="l"] > rect',
  count: n,
}));

runThingsTests({
  tag: 'ki-scene-stack',
  name: 'Stack of layers',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/stack/five-layers/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S7', 'S8', 'S9', 'S10', 'S11', 'S12'],
  invalid: { layers: [{ label: 7 }] },
  diagnostics: [
    'data.layers needs 2 to 6 items (got 1)',
    'data.layers[0].label must be text',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 0, part: 'l0', other: 'l1', token: '--ki-scene-node', target: 'rect' },
  reference: [
    { part: 'l0', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'l2', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'l4', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'tk', kind: 'circle', keys: ['r'], worldCenter: true },
  ],
});
