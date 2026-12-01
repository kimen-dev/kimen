// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-venn.js';
import { compareSuite } from './compare-fixture.js';
import profile from './fixtures/references/venn/two-sets/profile.json';
import sample from './fixtures/references/venn/two-sets/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [2, 6].map((count) => {
  const items = Array.from({ length: count }, () => long);
  return {
    input: {
      ...sample,
      data: { a: { name: long, items }, b: { name: long, items }, shared: items, name: long },
    },
    duration: 8.4,
    count,
  };
});
const invalid = {
  ...sample,
  data: { ...sample.data, a: { ...sample.data.a, items: ['One'] }, c: sample.data.b },
  say: [],
};
const messages = [
  'data.c is not a field of venn',
  'data.a.items needs 2 to 6 items (got 1)',
  'say needs 4 lines, one per step (got 0)',
];

compareSuite({
  define: defineCustomElement,
  name: 'Intersection',
  sample,
  times: profile.times,
  ids: {
    playback: 'S25',
    geometry: 'S26',
    invalid: 'S27',
    reduced: 'S28',
    keyboard: 'S29',
    part: 'S30',
  },
  edges,
  countSelector: '[part^="i"] text',
  invalid,
  messages,
  override: {
    part: 'ta',
    paint: 'fill',
    token: '--ki-scene-ink',
    first: '[part="ta"] text',
    other: '[part="tb"] text',
    step: 1,
  },
});
