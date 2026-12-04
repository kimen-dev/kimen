// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import { browserFixtures } from './ssr-fixtures.ts';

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

test('S16: both initially open drawer variants expose authored content before enhancement', async () => {
  for (const fullDocument of [true, false]) {
    const { html } = await renderToString(
      `<ki-drawer id="modal" placement="bottom" heading="Confirm" open>
        <p>Review changes</p><a slot="footer" href="#help">Help</a>
      </ki-drawer>
      <ki-drawer id="nonmodal" modal="false" heading="Notes" open>
        <p>Saved notes</p>
      </ki-drawer>`,
      { fullDocument, removeUnusedStyles: false },
    );
    const tree = createFragment(html);
    for (const [id, role, content] of [
      ['modal', null, 'Review changes'],
      ['nonmodal', 'dialog', 'Saved notes'],
    ]) {
      const host = tree.querySelector(`#${id}`);
      const fallback = host
        ?.querySelector('template')
        ?.content.querySelector('[data-ssr-fallback]');
      assert.ok(fallback, id);
      assert.equal(fallback.getAttribute('role'), role);
      assert.ok(fallback.hasAttribute('aria-labelledby'));
      assert.ok(!fallback.hasAttribute('aria-modal') && !fallback.hasAttribute('hidden'));
      assert.ok(fallback.querySelector('[part="body"] slot:not([name])'));
      assert.match(host.textContent, new RegExp(content, 'u'));
    }
    const modal = tree.querySelector('#modal').querySelector('template').content;
    assert.ok(modal.querySelector('[part="footer"]:not([hidden]) slot[name="footer"]'));
  }
});

test('S16: initially open native disclosures deliver an open details element', async () => {
  const { html } = await renderToString(
    '<ki-details open summary="More"><p>Details body</p></ki-details><ki-reasoning open>Reasoning body</ki-reasoning>',
    { fullDocument: false, removeUnusedStyles: false },
  );
  for (const tag of ['ki-details', 'ki-reasoning']) {
    const host = createFragment(html).querySelector(tag);
    assert.ok(host?.querySelector('template')?.content.querySelector('details[open]'), tag);
  }
});

test('S16: initially open menu and notification panels are readable without the top layer', async () => {
  const { html } = await renderToString(
    `<ki-user-menu open name="Account settings"></ki-user-menu>
     <ki-notification-center open heading="Activity"><ki-notification notification-id="job" title="Update complete"></ki-notification></ki-notification-center>`,
    { fullDocument: false, removeUnusedStyles: false },
  );
  for (const [tag, label] of [
    ['ki-user-menu', 'Account settings'],
    ['ki-notification-center', 'Activity'],
  ]) {
    const host = createFragment(html).querySelector(tag);
    const panel = host?.querySelector('template')?.content.querySelector('[part="panel"]');
    assert.ok(panel && !panel.hasAttribute('popover'), tag);
    assert.ok(panel.textContent.includes(label), tag);
  }
});

test('S16: an initially open tour presents its authored instructions without layout', async () => {
  const { html } = await renderToString(
    `<button id="import">Import</button><ki-tour open>
       <ki-tour-step for="import" heading="Import data">Choose a CSV.</ki-tour-step>
     </ki-tour>`,
    { fullDocument: false, removeUnusedStyles: false },
  );
  const host = createFragment(html).querySelector('ki-tour');
  const panel = host
    ?.querySelector('template')
    ?.content.querySelector('[part="panel"]:not([popover])');
  assert.equal(panel?.querySelector('h2')?.textContent?.trim(), 'Import data');
  assert.equal(panel?.querySelector('[part="body"]')?.textContent?.trim(), 'Choose a CSV.');
});

test('S16: anchored menus and popovers expose their authored open surfaces', async () => {
  for (const fullDocument of [true, false]) {
    const { html } = await renderToString(browserFixtures['anchored-overlays'].document, {
      fullDocument,
      removeUnusedStyles: false,
    });
    const output = createFragment(html);
    for (const [tag, part] of [
      ['ki-menu', 'popup'],
      ['ki-popover', 'surface'],
    ]) {
      const shadow = output.querySelector(tag)?.querySelector('template')?.content;
      const surface = shadow?.querySelector(`[part="${part}"]`);
      assert.ok(surface, tag);
      assert.equal(surface.hasAttribute('popover'), false, tag);
      assert.ok(surface.querySelector('slot'), tag);
    }
  }
  const { html } = await renderToString(
    '<ki-menu open anchor="missing"></ki-menu><ki-popover open for="missing"></ki-popover>',
    { fullDocument: false, removeUnusedStyles: false },
  );
  for (const tag of ['ki-menu', 'ki-popover']) {
    const shadow = createFragment(html).querySelector(tag)?.querySelector('template')?.content;
    assert.ok(shadow?.querySelector('[popover="manual"]'), tag);
  }
});
