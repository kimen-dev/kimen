// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S16: first-render input and checkbox expose the authored validation correction', async () => {
  for (const tag of ['ki-input', 'ki-checkbox']) {
    const { html } = await renderToString(
      `<${tag} label="Review" custom-error="Correct this field"></${tag}>
      <${tag} id="disabled" disabled custom-error="Hidden when disabled"></${tag}>`,
      { fullDocument: false, removeUnusedStyles: false },
    );
    const output = createFragment(html);
    const shadow = output.querySelector(tag)?.querySelector('template')?.content;
    const field = shadow?.querySelector('input');
    assert.equal(field?.getAttribute('aria-invalid'), 'true', tag);
    const description = field?.getAttribute('aria-describedby');
    assert.ok(description, tag);
    assert.equal(
      shadow.querySelector(`[id="${description}"]`)?.textContent?.trim(),
      'Correct this field',
      tag,
    );
    const disabled = output.querySelector('#disabled > template')?.content;
    assert.equal(disabled?.querySelector('input')?.getAttribute('aria-invalid'), 'false', tag);
    assert.ok(
      !disabled?.querySelector('[part="error"]')?.textContent?.includes('Hidden when disabled'),
      tag,
    );
  }
});
