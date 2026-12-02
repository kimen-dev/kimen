// @spec:266-scenes-quantities
import { defineCustomElement } from '../dist/components/ki-scene-distribution.js';
import example from '../tests/fixtures/quantities/distribution.json';
import { runQuantitiesBehavior } from './quantities-fixture.js';
import profile from './fixtures/references/distribution/card/profile.json';

runQuantitiesBehavior({
  tag: 'ki-scene-distribution',
  name: 'Distribution',
  define: defineCustomElement,
  example,
  times: profile.times,
  scenarios: ['S29', 'S32', 'S33', 'S34', 'S35', 'S31'],
  part: 'tk0',
  ink: '--ki-scene-ink-muted',
  partStep: 1,
  invalid: { ...example.data, samples: [1.01], binCount: 9, axis: ['0'] },
  errors: ['data.axis', 'data.binCount', 'data.samples', 'data.samples[0]', 'say'],
});
