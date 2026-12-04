// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S16: an authored open dialog exposes a readable section and its footer before enhancement', async () => {
  const { html } = await renderToString(
    '<ki-dialog open heading="Confirm" confirm-label="Confirm action">Review changes<a slot="footer" href="#help">Help</a></ki-dialog>',
    { fullDocument: false, removeUnusedStyles: false },
  );
  const host = createFragment(html).querySelector('ki-dialog');
  const fallback = host.querySelector('template').content.querySelector('section[aria-labelledby]');
  assert.ok(fallback);
  assert.equal(fallback.querySelector('h2')?.textContent, 'Confirm');
  assert.ok(fallback.querySelector('slot:not([name])'));
  assert.ok(fallback.querySelector('[part="footer"]:not([hidden]) slot[name="footer"]'));
  assert.ok(!fallback.querySelector('button'));
  assert.match(host.textContent, /Review changes/u);
});
