// @spec:309-web-ssr-progressive-enhancement
// @spec:011-ki-alert
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S19: generated scripted actions are inert before registration and native links stay usable', async () => {
  for (const serializeShadowRoot of ['declarative-shadow-dom', 'scoped']) {
    const { html } = await renderToString(
      '<ki-alert tone="danger" heading="Save failed" dismissible><a slot="actions" href="/help">Help</a></ki-alert>',
      { fullDocument: false, serializeShadowRoot, removeUnusedStyles: false },
    );
    const fragment = createFragment(html);
    const alert = fragment.querySelector('ki-alert');
    const surface = alert.querySelector('template')?.content ?? alert;
    const dismiss = surface.querySelector('[part="dismiss"]');
    assert.equal(dismiss.getAttribute('data-ki-ssr-action'), 'ki-alert');
    assert.equal(alert.querySelector('a').hasAttribute('data-ki-ssr-action'), false);
    assert.match(html, /:not\(:defined\)[^{]*\[data-ki-ssr-action[^}]*interactivity:inert/u);
  }
});
