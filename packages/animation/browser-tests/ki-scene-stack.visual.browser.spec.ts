 
import { runVisualSuite } from '../../elements/browser-tests/visual/harness.js';
import { defineCustomElement } from '../dist/components/ki-scene-stack.js';
import gallery from '../src/components/ki-scene-stack/gallery.js';

runVisualSuite({ name: 'ki-scene-stack', gallery, define: [defineCustomElement], scheme: 'light' });
runVisualSuite({ name: 'ki-scene-stack', gallery, define: [defineCustomElement], scheme: 'dark' });
