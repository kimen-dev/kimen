// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-token-stream.js';
import gallery from '../src/components/ki-scene-token-stream/gallery.js';

runVisualSuite({
  name: 'ki-scene-token-stream',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-token-stream',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
