// @spec:265-scenes-things
import { defineCustomElement } from '../dist/components/ki-scene-anatomy.js';
import profile from './fixtures/references/anatomy/http-request/profile.json';
import input from './fixtures/references/anatomy/http-request/spec.json';
import { runThingsTests } from './things-fixture.js';

const long = 'W'.repeat(60);
const limits = [2, 6].map((n) => ({
  input: {
    ...input,
    data: { ...input.data, block: Array<string>(n).fill(long), body: Array<string>(n).fill(long) },
  },
  time: 8.999,
  selector: '[part^="h"] > text, [part^="b"] > text',
  count: 2 * n,
}));

runThingsTests({
  tag: 'ki-scene-anatomy',
  name: 'Anatomy',
  define: defineCustomElement,
  input,
  profile,
  captured: import.meta.glob<unknown>(
    './fixtures/references/anatomy/http-request/captured/step-*.json',
    { eager: true, import: 'default' },
  ),
  identifiers: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
  invalid: {
    parts: Array<string>(5).fill('Zone'),
    chips: ['POST'],
    block: [7],
    body: Array<string>(7).fill('Value'),
  },
  diagnostics: [
    'data.parts needs 4 items (got 5)',
    'data.chips needs 2 items (got 1)',
    'data.block needs 2 to 6 items (got 1)',
    'data.block[0] must be text',
    'data.body needs 2 to 6 items (got 7)',
    'say needs 6 lines, one per step (got 1)',
  ],
  limits,
  override: { step: 1, part: 'cm', other: 'm', token: '--ki-scene-accent-text', target: 'text' },
  reference: [
    { part: 'card', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'm', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'r', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'h', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'b', kind: 'rect', keys: ['x', 'y', 'width', 'height'] },
    { part: 'cm', kind: 'text', keys: ['x', 'y'] },
    { part: 'cr', kind: 'text', keys: ['x', 'y'] },
    { part: 'ch', kind: 'text', keys: ['x', 'y'] },
    { part: 'cb', kind: 'text', keys: ['x', 'y'] },
  ],
});
