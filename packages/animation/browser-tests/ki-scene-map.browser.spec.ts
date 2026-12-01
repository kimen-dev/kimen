// @spec:265-scenes-things
import { defineCustomElement } from '../dist/components/ki-scene-map.js';
import profile from './fixtures/references/map/three-places/profile.json';
import input from './fixtures/references/map/three-places/spec.json';
import { runThingsTests } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: { ...input, data: { places: Array<string>(n).fill(long), note: long } },
  time: 8.399,
  selector: '[part="n"], [part="s"], circle[part^="site"]',
  count: n,
}));

runThingsTests({
  tag: 'ki-scene-map',
  name: 'Map',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/map/three-places/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S25', 'S26', 'S27', 'S28', 'S29', 'S30'],
  invalid: { places: [7], note: {} },
  diagnostics: [
    'data.places needs 2 to 6 items (got 1)',
    'data.places[0] must be text',
    'data.note must be text',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 0, part: 'nt', other: 'st', token: '--ki-scene-ink', target: 'text' },
  reference: [
    { part: 'land', kind: 'path', keys: [] },
    { part: 'rt', kind: 'path', keys: [] },
    { part: 'n', kind: 'circle', keys: ['cx', 'cy', 'r'], worldCenter: true },
    { part: 'c', kind: 'circle', keys: ['cx', 'cy', 'r'], worldCenter: true },
    { part: 's', kind: 'circle', keys: ['cx', 'cy', 'r'], worldCenter: true },
    { part: 'tk', kind: 'circle', keys: ['r'], worldCenter: true },
    { part: 'st', kind: 'text', keys: ['x', 'y'] },
    { part: 'note', kind: 'text', keys: ['x', 'y'] },
  ],
});
