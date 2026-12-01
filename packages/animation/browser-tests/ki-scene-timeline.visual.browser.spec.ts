 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-timeline.js';
import gallery from '../src/components/ki-scene-timeline/gallery.js';

runVisualSuite({
  name: 'ki-scene-timeline',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-timeline',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
