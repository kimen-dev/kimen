// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S19: toast text has a disabled, named dismiss control before the client can act', async () => {
  const { html } = await renderToString('<ki-toast>Saved</ki-toast>', {
    fullDocument: false,
    removeUnusedStyles: false,
  });
  const toast = createFragment(html).querySelector('ki-toast');
  const dismiss = toast.querySelector('template').content.querySelector('ki-icon-button');
  const button = dismiss.querySelector('template').content.querySelector('button');
  assert.equal(button.getAttribute('aria-label'), 'Dismiss');
  assert.equal(dismiss.hasAttribute('inert'), false);
  assert.equal(button.hasAttribute('disabled'), true);
  assert.equal(toast.textContent.trim(), 'Saved');
});
