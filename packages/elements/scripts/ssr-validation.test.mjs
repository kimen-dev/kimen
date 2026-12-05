// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import { browserFixtures } from './ssr-fixtures.ts';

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

test('S16: a textarea, switch, select and radio group announce authored errors on first paint', async () => {
  const cases = [
    ['ki-textarea', '<ki-textarea label="Notes" custom-error="Correct the notes"></ki-textarea>'],
    ['ki-switch', '<ki-switch custom-error="Check this setting">Enabled</ki-switch>'],
    [
      'ki-select',
      '<ki-select label="Region" custom-error="Choose another region"><ki-option value="eu">Europe</ki-option></ki-select>',
    ],
    [
      'ki-radio-group',
      '<ki-radio-group label="Plan" custom-error="Change your plan"><ki-radio value="standard">Standard</ki-radio></ki-radio-group>',
    ],
  ];
  for (const [tag, markup] of cases) {
    const authored = createFragment(markup).querySelector(tag).getAttribute('custom-error');
    const { html } = await renderToString(markup, {
      fullDocument: false,
      removeUnusedStyles: false,
    });
    const shadow = createFragment(html).querySelector(tag).querySelector('template').content;
    const field = shadow.querySelector('[aria-invalid="true"]');
    const message = shadow.querySelector('[part="error"]:not([hidden])');
    assert.ok(field, tag);
    assert.equal(message?.textContent?.trim(), authored, tag);
    assert.ok(field.getAttribute('aria-describedby')?.split(/\s+/u).includes(message.id), tag);
  }
});

test('S16: disabled fieldsets suppress native editing and errors except in the first legend', async () => {
  const { html } = await renderToString(browserFixtures.fieldsets.document, {
    fullDocument: false,
    removeUnusedStyles: false,
  });
  const output = createFragment(html);
  for (const [id, disabled] of [
    ['disabled-input', true],
    ['disabled-checkbox', true],
    ['nested-input', true],
    ['later-input', true],
    ['legend-input', false],
    ['legend-checkbox', false],
  ]) {
    const shadow = output.querySelector(`#${id} > template`)?.content;
    const field = shadow?.querySelector('input');
    assert.ok(field, id);
    assert.equal(field.hasAttribute('disabled'), disabled, id);
    assert.equal(field.getAttribute('aria-invalid'), String(!disabled), id);
    assert.equal(
      Boolean(shadow.querySelector('[part="error"]')?.textContent?.trim()),
      !disabled,
      id,
    );
  }
});

test('S16: native invalid fields override the shared filled and outlined appearance colors', async () => {
  for (const tag of ['ki-input', 'ki-textarea']) {
    const { html } = await renderToString(
      `<${tag} appearance="filled" custom-error="Correct this field"></${tag}>`,
      { fullDocument: false, removeUnusedStyles: false },
    );
    const shadow = createFragment(html).querySelector('template')?.content;
    assert.ok(shadow?.querySelector('[part="field"] > [aria-invalid="true"]'), tag);
    const css = shadow.querySelector('style').textContent;
    assert.match(
      css,
      /:has\([^{}]+aria-invalid[^{}]+\)\s*\{[^{}]*--_ki-field-appearance-border:\s*initial/u,
      tag,
    );
  }
});

test('S19: a scoped required select cannot invalidate a valid native form before registration', async () => {
  const { Window } = await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  );
  const { html } = await renderToString(
    '<form><input name="profile" value="Saved" required><ki-select label="Region" name="region" required value="eu"><ki-option value="eu">Europe</ki-option></ki-select></form>',
    { fullDocument: false, serializeShadowRoot: 'scoped' },
  );
  const window = new Window({ settings: { disableCSSFileLoading: true } });
  try {
    window.document.body.innerHTML = html;
    const form = window.document.querySelector('form');
    assert.equal(form.querySelector('input').validity.valid, true);
    assert.equal(form.checkValidity(), true);
    assert.deepEqual([...new window.FormData(form)], [['profile', 'Saved']]);
  } finally {
    await window.happyDOM.close();
  }
});
