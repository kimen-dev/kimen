// @spec:309-web-ssr-progressive-enhancement
// @spec:122-ki-tree
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import { flattenedTree, treeDifference } from './ssr-composed-tree.mjs';
import { nativeFormValidity, receivingFormValidity } from './ssr-form-validity.mjs';

async function render(markup, serializeShadowRoot) {
  const { html } = await renderToString(markup, { fullDocument: false, serializeShadowRoot });
  return createFragment(html);
}

const tree = `<ki-tree label="Project files">
  <ki-tree-item expanded>Project
    <ki-tree-item><a href="/overview">Overview</a></ki-tree-item>
    <ki-tree-item slot="children"><a href="/settings">Settings</a></ki-tree-item>
  </ki-tree-item>
</ki-tree>`;
const mixed = { default: 'declarative-shadow-dom', scoped: ['ki-tree-item'] };

test('S2: generated scoped editors do not add invalidity to an authored form', async () => {
  const { Window } = await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  );
  const window = new Window();
  try {
    const markup =
      '<form data-ssr-source="form"><input name="name" required value="A"><ki-input label="Draft" required></ki-input></form>';
    const scoped = await render(markup, 'scoped');
    assert.equal(scoped.querySelector('ki-input input').getAttribute('form'), '');
    const [form] = nativeFormValidity(window.document, scoped.innerHTML);
    assert.equal(form.valid, true);
    assert.equal(form.controls.length, 1);
    const draft = window.document.querySelector('input[form=""]');
    assert.equal(draft.validity.valueMissing, true);
  } finally {
    await window.happyDOM.close();
  }
});

test('S2: native form snapshots retain fieldset context and optional checked values', async () => {
  const { Window } = await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  );
  const window = new Window();
  try {
    const markup = `<form id="settings" data-ssr-source="form">
      <input type="checkbox" name="remember" checked>
    </form>
    <fieldset disabled><input name="address" form="settings" required></fieldset>`;
    const { document } = window;
    const [original] = nativeFormValidity(document, markup);
    assert.equal(
      document.querySelector('input[name="address"]').parentElement.localName,
      'fieldset',
    );
    assert.equal(original.valid, true);
    assert.deepEqual(original.entries, [['remember', 'on']]);
    const [enabled] = nativeFormValidity(
      document,
      markup.replace(/fieldset disabled/u, 'fieldset'),
    );
    assert.equal(enabled.valid, false);
    const [unchecked] = nativeFormValidity(document, markup.replace(/ checked/u, ''));
    assert.deepEqual(unchecked.entries, []);
    assert.deepEqual(unchecked.controls, original.controls);
  } finally {
    await window.happyDOM.close();
  }
});

test('S2: scoped markup hides unassigned source while preserving the original text for upgrade', async () => {
  const source = 'const sample = load(3);';
  const markup = `<ki-code-block language="js">${source}</ki-code-block>`;
  const dsd = await render(markup, 'declarative-shadow-dom');
  const scoped = await render(markup, 'scoped');
  assert.equal(treeDifference(flattenedTree(dsd), flattenedTree(scoped)), undefined);
  assert.equal(
    scoped.querySelector('ki-code-block > [hidden][data-ki-ssr-unassigned="text"]')?.textContent,
    source,
  );
  assert.equal(scoped.querySelector('ki-code-block code')?.textContent, source);
});

test('S2, S13: expanded branches expose the same labelled hierarchy in every shadow mode', async () => {
  const dsd = await render(tree, 'declarative-shadow-dom');
  const expected = flattenedTree(dsd);
  for (const mode of ['scoped', mixed]) {
    const scoped = await render(tree, mode);
    assert.equal(treeDifference(expected, flattenedTree(scoped)), undefined);
    const branch = scoped.querySelector('ki-tree-item');
    const row = branch.querySelector('[part="row"]');
    const group = branch.querySelector('[part="group"]');
    assert.equal(row.getAttribute('role'), 'treeitem');
    assert.equal(row.getAttribute('aria-expanded'), 'true');
    assert.equal(row.getAttribute('aria-owns'), group.id);
    assert.equal(group.getAttribute('role'), 'group');
    assert.equal(group.hasAttribute('hidden'), false);
    assert.deepEqual(
      group.querySelectorAll('a').map((link) => link.getAttribute('href')),
      ['/overview', '/settings'],
    );
  }
  const row = dsd
    .querySelector('ki-tree-item')
    .querySelector('template')
    .content.querySelector('[part="row"]');
  assert.equal(row.getAttribute('role'), 'treeitem');
  assert.equal(row.getAttribute('aria-expanded'), 'true');
});

test('S2: the composed comparison detects projection order, visibility, inertness and text', () => {
  const dsd = createFragment(
    '<x-host><template shadowrootmode="open"><slot name="first"></slot><slot>Fallback</slot></template><i slot="first">First</i></x-host>',
  );
  const scoped = createFragment('<x-host><i>First</i>Fallback</x-host>');
  const expected = flattenedTree(dsd);
  assert.equal(treeDifference(expected, flattenedTree(scoped)), undefined);
  for (const change of [
    '<x-host>Fallback<i>First</i></x-host>',
    '<x-host><i hidden>First</i>Fallback</x-host>',
    '<x-host><i inert>First</i>Fallback</x-host>',
    '<x-host><i>Changed</i>Fallback</x-host>',
  ]) {
    assert.ok(treeDifference(expected, flattenedTree(createFragment(change))));
  }
});

test('S2: slot projection preserves a separating space between text runs', () => {
  const dsd = createFragment(
    '<x-host><template shadowrootmode="open"><span>Read<slot></slot>updates</span></template> </x-host>',
  );
  const scoped = createFragment('<x-host><span>Read updates</span></x-host>');
  const missingSpace = createFragment('<x-host><span>Readupdates</span></x-host>');
  assert.equal(treeDifference(flattenedTree(dsd), flattenedTree(scoped)), undefined);
  assert.ok(treeDifference(flattenedTree(dsd), flattenedTree(missingSpace)));
});

test('S2: the scoped colour picker styles its generated value after ID rewriting', async () => {
  const { Window } = await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  );
  const window = new Window();
  try {
    const scoped = await render(
      '<ki-color-picker label="Accent" value="#0055aa"></ki-color-picker>',
      'scoped',
    );
    window.document.body.innerHTML = scoped.innerHTML;
    const picker = window.document.querySelector('ki-color-picker');
    const trigger = picker.querySelector('[part="trigger"]');
    const valueId = trigger.getAttribute('aria-labelledby').split(' ')[1];
    const value = window.document.getElementById(valueId);
    assert.ok(value);
    assert.equal(window.getComputedStyle(value).flexGrow, '1');
  } finally {
    await window.happyDOM.close();
  }
});

test('S2: a standalone scoped fragment cannot add fields to its receiving form', async () => {
  const { Window } = await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  );
  const window = new Window({ settings: { disableCSSFileLoading: true } });
  try {
    const source =
      '<ki-input label="Draft" name="draft" required></ki-input>' +
      '<ki-switch name="notify" checked>Notify</ki-switch>';
    const expected = receivingFormValidity(window.document, '');
    for (const mode of ['declarative-shadow-dom', 'scoped']) {
      const { html } = await renderToString(source, {
        fullDocument: false,
        serializeShadowRoot: mode,
      });
      assert.deepEqual(receivingFormValidity(window.document, html), expected, mode);
    }
  } finally {
    await window.happyDOM.close();
  }
});
