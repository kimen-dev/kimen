// @spec:266-scenes-quantities
import { defineCustomElement } from '../dist/components/ki-scene-big-number.js';
import example from '../tests/fixtures/quantities/big-number.json';
import { runQuantitiesBehavior } from './quantities-fixture.js';
import profile from './fixtures/references/big-number/card/profile.json';

runQuantitiesBehavior({
  tag: 'ki-scene-big-number',
  name: 'Key figure',
  define: defineCustomElement,
  example,
  times: profile.times,
  scenarios: ['S1', 'S4', 'S5', 'S6', 'S7', 'S3'],
  part: 'q',
  ink: '--ki-scene-ink-muted',
  partStep: 0,
  invalid: { ...example.data, factors: ['1'], value: '86,400' },
  errors: ['data.value', 'data.factors', 'data.operators', 'say'],
});
