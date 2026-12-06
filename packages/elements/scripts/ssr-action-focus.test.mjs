// @spec:309-web-ssr-progressive-enhancement
// @spec:011-ki-alert
// @spec:122-ki-tree
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

import { scriptedActionExamples } from './ssr-example-fixtures.mjs';
import { checkFirstPaint, composeExample } from './ssr-example-states.mjs';
import { browserFixtures } from './ssr-fixtures.ts';

test('S16: both stylesheet fixtures render twenty usable links before registration', async () => {
  for (const { document } of [browserFixtures.inline, browserFixtures.linked]) {
    const { html } = await renderToString(document, {
      serializeShadowRoot: 'declarative-shadow-dom',
    });
    const page = createFragment(html);
    const hosts = page.querySelectorAll('ki-button');
    assert.equal(hosts.length, 20);
    for (const host of hosts) {
      const link = host.querySelector('template').content.querySelector('a[href]');
      assert.ok(link, 'The repeated control needs a native action before registration');
      assert.ok(page.querySelector(link.getAttribute('href')));
      assert.equal(link.getAttribute('aria-disabled'), null);
    }
  }
});

test('S19: generated scripted controls are unavailable before registration and native links stay usable', async () => {
  for (const serializeShadowRoot of ['declarative-shadow-dom', 'scoped']) {
    const { html } = await renderToString(
      '<ki-alert tone="danger" heading="Save failed" dismissible><a slot="actions" href="/help">Help</a></ki-alert>',
      { fullDocument: false, serializeShadowRoot, removeUnusedStyles: false },
    );
    const fragment = createFragment(html);
    const alert = fragment.querySelector('ki-alert');
    const surface = alert.querySelector('template')?.content ?? alert;
    const dismiss = surface.querySelector('[part="dismiss"]');
    assert.equal(dismiss.hasAttribute('disabled'), true);
    assert.equal(alert.querySelector('a').hasAttribute('data-ki-ssr-action'), false);
  }
});

test('S13: disabling scripted controls preserves the documented tree and chart range content', async () => {
  for (const serializeShadowRoot of ['declarative-shadow-dom', 'scoped']) {
    const { html } = await renderToString(scriptedActionExamples.join(''), {
      fullDocument: false,
      serializeShadowRoot,
    });
    const fragment = createFragment(html);
    const roots = (host) => host.querySelector('template')?.content ?? host;
    const leaf = fragment.querySelector('ki-tree-item[selected]');
    const row = roots(leaf).querySelector('[role="treeitem"]');
    assert.equal(row.getAttribute('aria-disabled'), 'true');
    assert.equal(row.getAttribute('tabindex'), '-1');
    assert.equal(row.hasAttribute('inert'), false);
    assert.match(leaf.textContent, /ki-dialog\.ts/u);
    const segment = roots(fragment.querySelector('ki-segment[value="week"]'));
    const radio = segment.querySelector('button[role="radio"]');
    assert.equal(radio.hasAttribute('disabled'), true);
    assert.equal(radio.getAttribute('aria-checked'), 'true');
    assert.doesNotMatch(
      html,
      /\[data-ki-ssr-action[^}]*\{[^}]*(?:interactivity:inert|visibility:hidden)/u,
    );
  }
});

test('S19: the invariant reports an unmarked generated action in scoped HTML', async () => {
  const input = composeExample('<ki-alert dismissible>Save failed</ki-alert>', false);
  const authored = createFragment(input);
  const output = createFragment(input);
  for (const host of output.querySelectorAll('ki-alert')) {
    host.className = 'sc-ki-alert-h hydrated';
    host.innerHTML = '<button class="dismiss sc-ki-alert" type="button">Dismiss</button>';
  }
  assert.deepEqual(await checkFirstPaint(output, authored), ['unavailable button is a tab stop']);
});

test('S13: a tree row without a tabindex leaves its native link as the tab stop', async () => {
  const input = composeExample(
    '<ki-tree selection="none"><ki-tree-item><a href="/guides">Guides</a></ki-tree-item></ki-tree>',
    false,
  );
  const { html } = await renderToString(input, {
    fullDocument: false,
    serializeShadowRoot: 'declarative-shadow-dom',
  });
  const output = createFragment(html);
  const item = output.querySelector('ki-tree-item');
  assert.equal(item.querySelector('a').getAttribute('tabindex'), '0');
  assert.equal(
    item
      .querySelector('template')
      .content.querySelector('[role="treeitem"]')
      .hasAttribute('tabindex'),
    false,
  );
  assert.deepEqual(await checkFirstPaint(output, createFragment(input)), []);
});
