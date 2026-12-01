// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser test harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-network.js';
import gallery from '../src/components/ki-scene-network/gallery.js';

runVisualSuite({
  name: 'ki-scene-network',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'ki-scene-network',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
