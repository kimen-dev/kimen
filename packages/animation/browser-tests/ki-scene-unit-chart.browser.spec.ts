// @spec:266-scenes-quantities
import { defineCustomElement } from '../dist/components/ki-scene-unit-chart.js';
import example from '../tests/fixtures/quantities/unit-chart.json';
import { runQuantitiesBehavior } from './quantities-fixture.js';
import profile from './fixtures/references/unit-chart/card/profile.json';

runQuantitiesBehavior({
  tag: 'ki-scene-unit-chart',
  name: 'Unit chart',
  define: defineCustomElement,
  example,
  times: profile.times,
  scenarios: ['S8', 'S11', 'S12', 'S13', 'S14', 'S10'],
  part: 't1',
  ink: '--ki-scene-accent-text',
  partStep: 2,
  invalid: { ...example.data, total: 2, markedCount: 3, marked: ' ' },
  errors: ['data.marked', 'data.markedCount', 'say'],
});
