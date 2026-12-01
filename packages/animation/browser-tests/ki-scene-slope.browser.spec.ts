// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-slope.js';
import { compareSuite } from './compare-fixture.js';
import profile from './fixtures/references/slope/six-rows/profile.json';
import sample from './fixtures/references/slope/six-rows/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 6].map((count) => ({
  input: {
    ...sample,
    data: {
      ...sample.data,
      rows: Array.from({ length: count }, (_, index) => ({
        left: `${long.slice(0, 40)}  ${String(index - 6)}`,
        right: `3  ${long.slice(0, 40)}`,
      })),
    },
  },
  duration: 8.4,
  count,
}));
const invalid = {
  ...sample,
  data: { ...sample.data, rows: [...sample.data.rows, { left: 'slow', right: 'fast' }] },
  say: [],
};
const messages = [
  'data.rows needs 2 to 6 items (got 7)',
  'data.rows[6].left must contain a label, two spaces and a decimal value with an optional unit',
  'data.rows[6].right must contain a decimal value with an optional unit, two spaces and a label',
  'say needs 4 lines, one per step (got 0)',
];

compareSuite({
  define: defineCustomElement,
  name: 'Slope chart',
  sample,
  times: profile.times,
  ids: {
    playback: 'S19',
    geometry: 'S20',
    invalid: 'S21',
    reduced: 'S22',
    keyboard: 'S23',
    part: 'S24',
  },
  edges,
  countSelector: 'circle[part^="p"]',
  invalid,
  messages,
  override: {
    part: 'hl',
    paint: 'fill',
    token: '--ki-scene-ink-muted',
    first: '[part="hl"] text',
    other: '[part="hr"] text',
    step: 1,
  },
});
