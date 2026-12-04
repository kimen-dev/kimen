// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S2: the returned scoped fragment contains its component stylesheet', async () => {
  const { html } = await renderToString('<ki-badge>Ready</ki-badge>', {
    fullDocument: false,
    removeUnusedStyles: false,
    serializeShadowRoot: 'scoped',
  });
  const fragment = createFragment(html);
  assert.equal(fragment.querySelector('ki-badge [part="badge"]')?.textContent?.trim(), 'Ready');
  assert.match(
    fragment.querySelector('style[data-styles]')?.textContent ?? '',
    /\.sc-ki-badge-h\{display:inline-flex/u,
  );
});
