// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only visual harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-custom.js';
import { defineScene } from '../dist/index.js';
import gallery, { checkout } from '../src/components/ki-scene-custom/gallery.js';

function register() {
  const result = defineScene(checkout);
  if (!result.ok && !result.errors.some((message) => message.includes('already exists'))) {
    throw new Error(result.errors.join('\n'));
  }
  defineCustomElement();
}

for (const scheme of ['light', 'dark'] as const) {
  runVisualSuite({ name: 'ki-scene-custom', gallery, define: [register], scheme });
}
