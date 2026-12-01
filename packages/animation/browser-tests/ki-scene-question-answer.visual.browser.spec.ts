 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-question-answer.js';
import gallery from '../src/components/ki-scene-question-answer/gallery.js';

runVisualSuite({
  name: 'ki-scene-question-answer',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-question-answer',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
