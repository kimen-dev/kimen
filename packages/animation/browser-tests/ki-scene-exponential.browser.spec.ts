// @spec:268-scenes-compose-time
import { defineCustomElement } from '../dist/components/ki-scene-exponential.js';
import { definition } from '../src/scenes/exponential.js';
import { runComposeTimeBrowserSuite } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'exponential',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S29', 'S30', 'S31', 'S32', 'S33', 'S34', 'S35'],
  override: { target: 'l0', peer: 'r0', token: '--ki-scene-mark', property: 'fill' },
});
