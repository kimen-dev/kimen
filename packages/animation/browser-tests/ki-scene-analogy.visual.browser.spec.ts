 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-analogy.js';
import gallery from '../src/components/ki-scene-analogy/gallery.js';

runVisualSuite({
  name: 'ki-scene-analogy',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-analogy',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
