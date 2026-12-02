// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only visual harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { input } from './fixture.js';

const spec = {
  ...input,
  data: { items: input.data.items.slice(0, 2) },
  say: input.say.slice(0, 3),
};
const gallery = {
  html: `<ki-scene-process motion="storyboard"><script type="application/json">${JSON.stringify(spec)}</script></ki-scene-process>`,
  width: 420,
};

runVisualSuite({
  name: 'scene-storyboard',
  gallery,
  define: [defineCustomElement],
  scheme: 'light',
});
runVisualSuite({
  name: 'scene-storyboard',
  gallery,
  define: [defineCustomElement],
  scheme: 'dark',
});
