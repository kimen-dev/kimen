 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-exponential.js';
import gallery from '../src/components/ki-scene-exponential/gallery.js';

runVisualSuite({
  name: 'ki-scene-exponential',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-exponential',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
