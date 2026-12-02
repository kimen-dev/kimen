// @spec:266-scenes-quantities
import { defineCustomElement } from '../dist/components/ki-scene-scale-ladder.js';
import example from '../tests/fixtures/quantities/scale-ladder.json';
import { runQuantitiesBehavior } from './quantities-fixture.js';
import profile from './fixtures/references/scale-ladder/card/profile.json';

runQuantitiesBehavior({
  tag: 'ki-scene-scale-ladder',
  name: 'Scale ladder',
  define: defineCustomElement,
  example,
  times: profile.times,
  scenarios: ['S15', 'S18', 'S19', 'S20', 'S21', 'S17'],
  part: 'a0',
  ink: '--ki-scene-ink',
  partStep: 0,
  invalid: { rungs: [{ size: 2, label: 'Object', illustration: 'planet' }] },
  errors: ['data.rungs', 'data.rungs[0].size', 'data.rungs[0].illustration', 'say'],
});
