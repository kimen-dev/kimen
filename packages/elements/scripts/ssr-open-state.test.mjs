// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

const modes = ['declarative-shadow-dom', 'scoped'];
async function firstPaint(markup, serializeShadowRoot) {
  const { html } = await renderToString(markup, {
    fullDocument: false,
    serializeShadowRoot,
    removeUnusedStyles: false,
  });
  return createFragment(html);
}
function surface(host) {
  return host.children.find((child) => child.hasAttribute('shadowrootmode'))?.content ?? host;
}
function visible(node) {
  assert.ok(node);
  for (let ancestor = node; ancestor?.nodeType === 1; ancestor = ancestor.parentElement) {
    assert.equal(ancestor.hasAttribute('hidden'), false);
    assert.equal(ancestor.hasAttribute('popover'), false);
    assert.ok(ancestor.localName !== 'dialog' || ancestor.hasAttribute('open'));
    assert.notEqual(ancestor.style.display, 'none');
  }
}

test('S16: initially open Search exposes suggestions in both presentations', async () => {
  for (const mode of modes) {
    for (const view of ['docked', 'fullscreen']) {
      const page = await firstPaint(
        `<ki-search mode="${view}" open><ki-search-suggestion value="account">Account settings</ki-search-suggestion><a slot="results" href="/results">All results</a></ki-search>`,
        mode,
      );
      const search = surface(page.querySelector('ki-search'));
      const panel = search.querySelector('[part="view"]');
      visible(panel);
      assert.match(panel.textContent, /Account settings/u);
    }
  }
});

test('S16: an open dialog includes its authored footer before upgrade', async () => {
  for (const mode of modes) {
    const page = await firstPaint(
      '<ki-dialog heading="Confirm" open><p>Confirm changes</p><a slot="footer" href="/help">Help</a></ki-dialog>',
      mode,
    );
    visible(surface(page.querySelector('ki-dialog')).querySelector('[part="footer"]'));
    visible(page.querySelector('a[href="/help"]'));
  }
});

test('S19: disabled checkbox groups disable their authored options without clearing selection', async () => {
  for (const mode of modes) {
    const page = await firstPaint(
      '<ki-checkbox-group disabled label="Regions"><ki-checkbox value="eu" checked>Europe</ki-checkbox><ki-checkbox value="us">United States</ki-checkbox></ki-checkbox-group>',
      mode,
    );
    const options = page
      .querySelectorAll('ki-checkbox')
      .map((host) => surface(host).querySelector('input'));
    assert.deepEqual(
      options.map((field) => field.hasAttribute('disabled')),
      [true, true],
    );
    assert.deepEqual(
      options.map((field) => field.hasAttribute('checked')),
      [true, false],
    );
    assert.deepEqual(
      options.map((field) => field.getAttribute('tabindex')),
      ['-1', '-1'],
    );
  }
});

test('S16: a toaster exposes only its active queue on first paint', async () => {
  for (const mode of modes) {
    const page = await firstPaint(
      '<ki-toaster max="1"><ki-toast duration="0">Earlier</ki-toast><ki-toast duration="0">Settings saved</ki-toast></ki-toaster>',
      mode,
    );
    visible(surface(page.querySelector('ki-toaster')).querySelector('[part="stack"]'));
    const [earlier, saved] = page.querySelectorAll('ki-toast');
    assert.equal(earlier.hasAttribute('queued'), true);
    assert.equal(saved.hasAttribute('queued'), false);
    visible(saved);
  }
});

test('S16: an open FAB Menu uses a CSS inset before geometry is available', async () => {
  for (const mode of modes) {
    const page = await firstPaint(
      '<ki-fab-menu open label="Actions"><ki-fab-menu-item>First</ki-fab-menu-item><ki-fab-menu-item>Second</ki-fab-menu-item></ki-fab-menu>',
      mode,
    );
    const menu = surface(page.querySelector('ki-fab-menu')).querySelector('[part="menu"]');
    visible(menu);
    assert.doesNotMatch(menu.getAttribute('style') ?? '', /NaN|undefined|Infinity|null/u);
  }
});
