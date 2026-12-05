// @spec:309-web-ssr-progressive-enhancement
// @spec:011-ki-alert
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

import { checkFirstPaint, composeExample } from './ssr-example-states.mjs';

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

test('S19: the invariant reports an unmarked generated action in scoped HTML', () => {
  const input = composeExample('<ki-alert dismissible>Save failed</ki-alert>', false);
  const authored = createFragment(input);
  const output = createFragment(input);
  for (const host of output.querySelectorAll('ki-alert')) {
    host.className = 'sc-ki-alert-h hydrated';
    host.innerHTML = '<button class="dismiss sc-ki-alert" type="button">Dismiss</button>';
  }
  assert.deepEqual(checkFirstPaint(output, authored), ['unavailable button is a tab stop']);
});
