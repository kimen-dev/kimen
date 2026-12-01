// @spec:266-scenes-quantities
import { defineCustomElement } from '../dist/components/ki-scene-aggregate.js';
import example from '../tests/fixtures/quantities/aggregate.json';
import { runQuantitiesBehavior } from './quantities-fixture.js';
import profile from './fixtures/references/aggregate/card/profile.json';

runQuantitiesBehavior({
  tag: 'ki-scene-aggregate',
  name: 'Aggregate',
  define: defineCustomElement,
  example,
  times: profile.times,
  scenarios: ['S22', 'S25', 'S26', 'S27', 'S28', 'S24'],
  part: 'ml',
  ink: '--ki-scene-ink-muted',
  partStep: 1,
  invalid: { ...example.data, values: ['5'], result: 'Mean' },
  errors: ['data.result', 'data.values', 'data.values[0]', 'say'],
});
