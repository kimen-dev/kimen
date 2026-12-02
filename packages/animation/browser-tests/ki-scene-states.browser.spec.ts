// @spec:268-scenes-compose-time
import { defineCustomElement } from '../dist/components/ki-scene-states.js';
import { definition } from '../src/scenes/states.js';
import { runComposeTimeBrowserSuite } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'states',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S36', 'S37', 'S38', 'S39', 'S40', 'S41', 'S42'],
  override: {
    target: 's0',
    peer: 's1',
    token: '--ki-scene-accent-soft',
    property: 'fill',
    child: 'rect',
  },
});
