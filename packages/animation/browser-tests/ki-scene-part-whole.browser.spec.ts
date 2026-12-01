// @spec:268-scenes-compose-time
import { defineCustomElement } from '../dist/components/ki-scene-part-whole.js';
import { definition } from '../src/scenes/part-whole.js';
import { runComposeTimeBrowserSuite } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'part-whole',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'],
  override: { target: 'w', peer: 's0', token: '--ki-scene-series-1', property: 'fill' },
});
