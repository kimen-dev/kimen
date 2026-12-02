// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only visual harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-term.js';
import gallery from '../src/components/ki-scene-term/gallery.js';

runVisualSuite({ name: 'ki-scene-term', gallery, define: [defineCustomElement], scheme: 'light' });
runVisualSuite({ name: 'ki-scene-term', gallery, define: [defineCustomElement], scheme: 'dark' });
