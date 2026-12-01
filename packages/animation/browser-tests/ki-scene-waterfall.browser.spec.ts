// @spec:268-scenes-compose-time
import { defineCustomElement } from '../dist/components/ki-scene-waterfall.js';
import { definition } from '../src/scenes/waterfall.js';
import { runComposeTimeBrowserSuite } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'waterfall',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14'],
  override: { target: 'b0', peer: 'b5', token: '--ki-scene-mark', property: 'fill' },
});
