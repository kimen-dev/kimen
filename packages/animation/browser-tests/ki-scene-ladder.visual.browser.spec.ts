 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-ladder.js';
import gallery from '../src/components/ki-scene-ladder/gallery.js';

runVisualSuite({
  name: 'ki-scene-ladder',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({ name: 'ki-scene-ladder', gallery, define: [defineCustomElement], scheme: 'dark' });
