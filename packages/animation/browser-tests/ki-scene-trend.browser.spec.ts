// @spec:268-scenes-compose-time
import { defineCustomElement } from '../dist/components/ki-scene-trend.js';
import { definition } from '../src/scenes/trend.js';
import { runComposeTimeBrowserSuite } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'trend',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S22', 'S23', 'S24', 'S25', 'S26', 'S27', 'S28'],
  override: { target: 'ax', peer: 'ln', token: '--ki-scene-connector', property: 'stroke' },
});
