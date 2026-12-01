// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-quadrant.js';
import { compareSuite } from './compare-fixture.js';
import profile from './fixtures/references/quadrant/six-items/profile.json';
import sample from './fixtures/references/quadrant/six-items/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 6].map((count) => ({
  input: {
    ...sample,
    data: {
      ...sample.data,
      items: Array.from({ length: count }, () => long),
      placements: Array.from({ length: count }, () => 3),
    },
  },
  duration: 8.2,
  count,
}));
const invalid = {
  ...sample,
  data: { ...sample.data, quadrants: sample.data.quadrants.slice(1), placements: [0, 4] },
};
const messages = [
  'data.quadrants needs 4 items (got 3)',
  'data.placements[1] must be one of: 0, 1, 2, 3',
  'data.placements must contain one quadrant index per item',
];

compareSuite({
  define: defineCustomElement,
  name: '2×2 matrix',
  sample,
  times: profile.times,
  ids: {
    playback: 'S31',
    geometry: 'S32',
    invalid: 'S33',
    reduced: 'S34',
    keyboard: 'S35',
    part: 'S36',
  },
  edges,
  countSelector: 'circle[part^="d"]',
  invalid,
  messages,
  override: {
    part: 'q0',
    paint: 'fill',
    token: '--ki-scene-ink-muted',
    first: '[part="q0"] text',
    other: '[part="q1"] text',
    step: 1,
  },
});
