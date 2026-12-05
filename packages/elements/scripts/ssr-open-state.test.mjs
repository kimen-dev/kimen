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

test('S16: a carousel counts authored slides without measuring them on the server', async () => {
  const calls = new Set();
  let restore = () => {};
  const { html } = await renderToString(
    '<ki-carousel label="Highlights"><ki-carousel-item>First</ki-carousel-item><ki-carousel-item>Second</ki-carousel-item></ki-carousel>',
    {
      fullDocument: false,
      serializeShadowRoot: 'declarative-shadow-dom',
      beforeHydrate(document) {
        const view = document.defaultView;
        const media = view.matchMedia;
        const bounds = Object.getOwnPropertyDescriptor(
          view.HTMLElement.prototype,
          'getBoundingClientRect',
        );
        view.matchMedia = (...args) => {
          calls.add('matchMedia');
          return media.apply(view, args);
        };
        Object.defineProperty(view.HTMLElement.prototype, 'getBoundingClientRect', {
          configurable: true,
          value() {
            calls.add('getBoundingClientRect');
            return bounds?.value.call(this);
          },
        });
        restore = () => {
          view.matchMedia = media;
          if (bounds)
            Object.defineProperty(view.HTMLElement.prototype, 'getBoundingClientRect', bounds);
          else delete view.HTMLElement.prototype.getBoundingClientRect;
        };
      },
    },
  ).finally(() => restore());
  assert.deepEqual([...calls], []);
  assert.match(html, /aria-label="Slide position, 1 \/ 2"/u);
});

test('S19: a disabled menu item has a disabled native button before upgrade', async () => {
  const page = await firstPaint('<ki-menu-item disabled>Unavailable</ki-menu-item>', modes[0]);
  const button = surface(page.querySelector('ki-menu-item')).querySelector('button');
  assert.equal(button.hasAttribute('disabled'), true);
});

test('S19: a disabled select has a disabled native validity control before upgrade', async () => {
  for (const mode of modes) {
    const page = await firstPaint(
      '<ki-select disabled label="Region"><option value="eu">Europe</option></ki-select>',
      mode,
    );
    const field = surface(page.querySelector('ki-select')).querySelector('select');
    assert.equal(field.hasAttribute('disabled'), true);
  }
});

test('S16: Tool Call exposes its authored payload in an initially expanded disclosure', async () => {
  for (const mode of modes) {
    for (const state of ['open', 'status="failed"']) {
      const page = await firstPaint(
        `<ki-tool-call name="verify" ${state}><p slot="output">Verification result</p></ki-tool-call>`,
        mode,
      );
      const disclosure = surface(page.querySelector('ki-tool-call')).querySelector('details');
      assert.ok(disclosure.hasAttribute('open'), `${mode} ${state}`);
      visible(disclosure.querySelector('[part="output"]'));
    }
  }
});
