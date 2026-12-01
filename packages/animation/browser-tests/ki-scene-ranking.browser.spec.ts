// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-ranking.js';
import { compareSuite } from './compare-fixture.js';
import profile from './fixtures/references/ranking/five-rows/profile.json';
import sample from './fixtures/references/ranking/five-rows/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 5].map((count) => ({
  input: {
    ...sample,
    data: {
      ...sample.data,
      rows: Array.from({ length: count }, () => long),
      values: {
        before: Array.from({ length: count }, () => 0),
        after: Array.from({ length: count }, () => 999999),
      },
    },
  },
  duration: 8.8,
  count,
}));
const invalid = {
  ...sample,
  data: { ...sample.data, values: { before: [9, -1], after: [2, 3, 4, 5, 6] } },
  say: [],
};
const messages = [
  'data.values.before[1] must be at least 0',
  'data.values.before must contain one score per row',
  'say needs 4 lines, one per step (got 0)',
];

compareSuite({
  define: defineCustomElement,
  name: 'Ranking',
  sample,
  times: profile.times,
  ids: {
    playback: 'S13',
    geometry: 'S14',
    invalid: 'S15',
    reduced: 'S16',
    keyboard: 'S17',
    part: 'S18',
  },
  edges,
  countSelector: 'rect[part^="b"]',
  invalid,
  messages,
  override: {
    part: 'b0',
    paint: 'fill',
    token: '--ki-scene-mark',
    first: '[part="b0"]',
    other: '[part="b1"]',
    step: 0,
  },
});
