 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-what-if.js';
import gallery from '../src/components/ki-scene-what-if/gallery.js';

runVisualSuite({
  name: 'ki-scene-what-if',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-what-if',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
