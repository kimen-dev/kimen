// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-trace.js';
import gallery from '../src/components/ki-scene-trace/gallery.js';

runVisualSuite({ name: 'ki-scene-trace', gallery, define: [defineCustomElement], scheme: 'light' });
runVisualSuite({ name: 'ki-scene-trace', gallery, define: [defineCustomElement], scheme: 'dark' });
