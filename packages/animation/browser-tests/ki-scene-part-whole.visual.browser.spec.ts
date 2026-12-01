 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-part-whole.js';
import gallery from '../src/components/ki-scene-part-whole/gallery.js';

runVisualSuite({
  name: 'ki-scene-part-whole',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-part-whole',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
