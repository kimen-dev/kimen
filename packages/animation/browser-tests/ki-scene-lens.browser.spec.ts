// @spec:265-scenes-things
import { defineCustomElement } from '../dist/components/ki-scene-lens.js';
import profile from './fixtures/references/lens/request-field/profile.json';
import input from './fixtures/references/lens/request-field/spec.json';
import { runThingsTests } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: { ...input, data: { finding: n === 2 ? 'X' : long, note: long } },
  time: 8.6,
  selector: '[part="field"] > rect',
  count: 240,
}));

runThingsTests({
  tag: 'ki-scene-lens',
  name: 'Lens',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/lens/request-field/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S19', 'S20', 'S21', 'S22', 'S23', 'S24'],
  invalid: { finding: 7, note: 'X'.repeat(61) },
  diagnostics: [
    'data.finding must be text',
    'data.note is longer than 60 characters',
    'say needs 4 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 3, part: 'co', other: 'note', token: '--ki-scene-accent-text', target: 'text' },
  reference: [
    { part: 'lens', kind: 'circle', keys: ['r'], worldCenter: true },
    { part: 'co', kind: 'text', keys: ['x', 'y'] },
    { part: 'note', kind: 'text', keys: ['x', 'y'] },
  ],
});
