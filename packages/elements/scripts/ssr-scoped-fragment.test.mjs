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

test('S2: a mixed fragment includes scoped CSS and DSD CSS in their respective delivery', async () => {
  const { html } = await renderToString('<ki-badge>Ready</ki-badge><ki-button>Save</ki-button>', {
    fullDocument: false,
    removeUnusedStyles: false,
    serializeShadowRoot: { default: 'declarative-shadow-dom', scoped: ['ki-badge'] },
  });
  const fragment = createFragment(html);
  assert.match(
    fragment.querySelector('style[data-styles]')?.textContent ?? '',
    /\.sc-ki-badge-h\{display:inline-flex/u,
  );
  assert.ok(fragment.querySelector('ki-badge [part="badge"]'));
  const button = fragment.querySelector('ki-button template[shadowrootmode="open"]');
  assert.match(button?.content.querySelector('style')?.textContent ?? '', /:host/u);
  assert.ok(button?.content.querySelector('button'));
});
