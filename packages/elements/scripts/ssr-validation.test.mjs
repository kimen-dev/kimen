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

test('S16: authored invalid styling and a checkbox group description are present on first paint', async () => {
  const { html } = await renderToString(
    `<ki-input label="Topic" custom-error="Correct topic"></ki-input>
    <ki-checkbox custom-error="Accept updates">Updates</ki-checkbox>
    <ki-checkbox-group label="Regions" custom-error="Select an option">
      <ki-checkbox value="eu">Europe</ki-checkbox>
    </ki-checkbox-group>`,
    { fullDocument: false, removeUnusedStyles: false },
  );
  const fragment = createFragment(html);
  for (const [tag, control, correction] of [
    ['ki-input', 'input', 'Correct topic'],
    ['ki-checkbox', 'input', 'Accept updates'],
    ['ki-checkbox-group', 'fieldset', 'Select an option'],
  ]) {
    const content = fragment.querySelector(`${tag} > template`)?.content;
    const field = content?.querySelector(control);
    assert.equal(field?.getAttribute('aria-invalid'), 'true', tag);
    const description = field?.getAttribute('aria-describedby');
    assert.ok(description, tag);
    assert.equal(content.querySelector(`#${description}`)?.textContent?.trim(), correction, tag);
    if (tag !== 'ki-checkbox-group') {
      assert.match(
        content.querySelector('style').textContent,
        /\[aria-invalid=["']?true["']?\]/u,
        tag,
      );
    }
  }
});
