// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S2: scoped fields keep label and description references local to each instance', async () => {
  for (const serializeShadowRoot of [
    'scoped',
    { default: 'declarative-shadow-dom', scoped: ['ki-input'] },
  ]) {
    const render = async (markup) =>
      (await renderToString(markup, { fullDocument: false, serializeShadowRoot })).html;
    const email = '<ki-input label="Email" custom-error="Correct email"></ki-input>';
    const phone = '<ki-input label="Phone" custom-error="Correct phone"></ki-input>';
    for (const html of [
      await render(email + phone),
      (await render(email)) + (await render(phone)),
    ]) {
      const page = createFragment(html);
      const ids = page.querySelectorAll('[id]').map((node) => node.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const [index, host] of page.querySelectorAll('ki-input').entries()) {
        const label = host.querySelector('label');
        const field = page.querySelector(`[id="${label.getAttribute('for')}"]`);
        assert.equal(field, host.querySelector('input'));
        const [description] = field.getAttribute('aria-describedby').split(' ');
        assert.equal(
          page.querySelector(`[id="${description}"]`)?.textContent.trim(),
          index === 0 ? 'Correct email' : 'Correct phone',
        );
      }
    }
  }
});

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
