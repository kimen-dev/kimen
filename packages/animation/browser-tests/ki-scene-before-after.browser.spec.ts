// @spec:267-scenes-compare
import { defineCustomElement } from '../dist/components/ki-scene-before-after.js';
import { compareSuite } from './compare-fixture.js';
import profile from './fixtures/references/before-after/two-states/profile.json';
import sample from './fixtures/references/before-after/two-states/spec.json';

const long = 'A long comparison label with enough words to reach the limit';

const edges = [
  {
    input: { ...sample, data: { before: long, after: long, subject: long } },
    duration: 7.8,
    count: 2,
  },
];
const invalid = {
  ...sample,
  data: { ...sample.data, subject: ' ', third: 'After again' },
  say: sample.say.slice(1),
};
const messages = [
  'data.third is not a field of before-after',
  'data.subject must not be blank',
  'say needs 3 lines, one per step (got 2)',
];

compareSuite({
  define: defineCustomElement,
  name: 'Before and after',
  sample,
  times: profile.times,
  ids: {
    playback: 'S7',
    geometry: 'S8',
    invalid: 'S9',
    reduced: 'S10',
    keyboard: 'S11',
    part: 'S12',
  },
  edges,
  countSelector: '[part="ta"] rect, [part="tb"] rect',
  invalid,
  messages,
  override: {
    part: 'ta',
    paint: 'fill',
    token: '--ki-scene-node-muted',
    first: '[part="ta"] rect',
    other: '[part="tb"] rect',
    step: 0,
  },
});
