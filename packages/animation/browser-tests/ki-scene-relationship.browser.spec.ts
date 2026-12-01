// @spec:266-scenes-quantities
import { defineCustomElement } from '../dist/components/ki-scene-relationship.js';
import example from '../tests/fixtures/quantities/relationship.json';
import { runQuantitiesBehavior } from './quantities-fixture.js';
import profile from './fixtures/references/relationship/card/profile.json';

runQuantitiesBehavior({
  tag: 'ki-scene-relationship',
  name: 'Relationship',
  define: defineCustomElement,
  example,
  times: profile.times,
  scenarios: ['S36', 'S39', 'S40', 'S41', 'S42', 'S38'],
  part: 'lx',
  ink: '--ki-scene-ink-muted',
  partStep: 0,
  invalid: { ...example.data, points: [{ x: 2, y: 0 }], outlierPoint: { x: 1 } },
  errors: ['data.points', 'data.points[0].x', 'data.outlierPoint.y', 'say'],
});
