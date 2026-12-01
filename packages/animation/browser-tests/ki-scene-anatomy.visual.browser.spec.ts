 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-anatomy.js';
import gallery from '../src/components/ki-scene-anatomy/gallery.js';

runVisualSuite({
  name: 'ki-scene-anatomy',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-anatomy',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
