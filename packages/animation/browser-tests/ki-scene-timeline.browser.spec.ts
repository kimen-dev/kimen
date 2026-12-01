// @spec:268-scenes-compose-time
import { defineCustomElement } from '../dist/components/ki-scene-timeline.js';
import { definition } from '../src/scenes/timeline.js';
import { runComposeTimeBrowserSuite } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'timeline',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S15', 'S16', 'S17', 'S18', 'S19', 'S20', 'S21'],
  override: { target: 'ax', peer: 'k0', token: '--ki-scene-connector', property: 'stroke' },
});
