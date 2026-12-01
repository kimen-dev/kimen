// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only visual harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-agents.js';
import gallery from '../src/components/ki-scene-agents/gallery.js';

runVisualSuite({
  name: 'ki-scene-agents',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({ name: 'ki-scene-agents', gallery, define: [defineCustomElement], scheme: 'dark' });
