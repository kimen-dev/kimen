 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-scale-ladder.js';
import gallery from '../src/components/ki-scene-scale-ladder/gallery.js';

runVisualSuite({
  name: 'ki-scene-scale-ladder',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-scale-ladder',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
