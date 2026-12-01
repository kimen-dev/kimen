// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser test harness.
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-tree.js';
import gallery from '../src/components/ki-scene-tree/gallery.js';

runVisualSuite({ name: 'ki-scene-tree', gallery, define: [defineCustomElement], scheme: 'light' });
runVisualSuite({ name: 'ki-scene-tree', gallery, define: [defineCustomElement], scheme: 'dark' });
