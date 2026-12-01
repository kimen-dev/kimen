// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-versus.js';
import { compareSuite } from './compare-fixture.js';
import profile from './fixtures/references/versus/three-criteria/profile.json';
import sample from './fixtures/references/versus/three-criteria/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const row = { left: long, right: long, criterion: long };
const edges = [2, 6].map((count) => ({
  input: {
    ...sample,
    data: { left: long, right: long, rows: Array.from({ length: count }, () => row) },
    say: Array.from({ length: count === 2 ? 4 : 6 }, () => 'Compare the options.'),
  },
  duration: count === 2 ? 8.6 : 11,
  count,
}));
const invalid = {
  ...sample,
  data: {
    ...sample.data,
    rows: [...sample.data.rows, row, row, row, { criterion: 'Time', left: '12 seconds' }],
  },
  say: [],
};
const messages = [
  'data.rows needs 2 to 6 items (got 7)',
  'data.rows[6].right is required',
  'say needs 6 lines, one per step (got 0)',
];

compareSuite({
  define: defineCustomElement,
  name: 'Versus',
  sample,
  times: profile.times,
  ids: { playback: 'S1', geometry: 'S2', invalid: 'S3', reduced: 'S4', keyboard: 'S5', part: 'S6' },
  edges,
  countSelector: '[part^="r"] rect',
  invalid,
  messages,
  override: {
    part: 'hr',
    paint: 'fill',
    token: '--ki-scene-node-muted',
    first: '[part="hr"] rect',
    other: '[part="hg"] rect',
    step: 0,
  },
});
