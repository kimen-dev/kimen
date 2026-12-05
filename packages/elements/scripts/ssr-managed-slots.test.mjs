// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import { flattenedTree, treeDifference } from './ssr-composed-tree.mjs';

async function checkModes(markup, tag, inspect) {
  const modes = [
    'declarative-shadow-dom',
    'scoped',
    { default: 'declarative-shadow-dom', scoped: [tag] },
  ];
  let dsd;
  for (const serializeShadowRoot of modes) {
    const { html } = await renderToString(markup, { fullDocument: false, serializeShadowRoot });
    const output = createFragment(html);
    const tree = flattenedTree(output);
    if (dsd) assert.equal(treeDifference(dsd, tree), undefined);
    else dsd = tree;
    inspect(output.querySelector(tag));
  }
}

function surface(host) {
  return host.children.find((child) => child.hasAttribute('shadowrootmode'))?.content ?? host;
}

test('S2: Tabs places the tabs and selected panel before slot relocation', async () => {
  await checkModes(
    '<ki-tabs label="Account" value="privacy"><ki-tab value="profile">Profile</ki-tab><ki-tab value="privacy">Privacy</ki-tab><ki-tab-panel value="profile">Profile settings</ki-tab-panel><ki-tab-panel value="privacy">Privacy settings</ki-tab-panel></ki-tabs>',
    'ki-tabs',
    (host) => {
      const tab = host.querySelector('ki-tab[value="privacy"]');
      const hidden = host.querySelector('ki-tab-panel[value="profile"]');
      const shown = host.querySelector('ki-tab-panel[value="privacy"]');
      assert.equal(tab.getAttribute('aria-selected'), 'true');
      assert.equal(tab.getAttribute('aria-controls'), shown.id);
      assert.equal(hidden.hasAttribute('hidden'), true);
      assert.equal(shown.hasAttribute('hidden'), false);
    },
  );
});

test('S2: Avatar Group preserves its initial overflow count in scoped output', async () => {
  await checkModes(
    '<ki-avatar-group max="1"><ki-avatar initials="AV"></ki-avatar><ki-avatar initials="SC"></ki-avatar></ki-avatar-group>',
    'ki-avatar-group',
    (host) => {
      assert.equal(surface(host).querySelector('[part="counter"]')?.textContent, '+1');
      assert.equal(host.querySelectorAll('ki-avatar[data-ki-avatar-group-overflow]').length, 1);
    },
  );
});

test('S2: a selection list exposes its selected row and indicator after slot relocation', async () => {
  await checkModes(
    '<ki-list label="Regions" selection="multiple"><ki-list-item value="eu" selected>Europe</ki-list-item><ki-list-item value="us">United States</ki-list-item></ki-list>',
    'ki-list',
    (host) => {
      const selected = host.querySelector('ki-list-item[value="eu"]');
      assert.equal(selected.getAttribute('role'), 'option');
      assert.equal(selected.getAttribute('aria-selected'), 'true');
      assert.ok(surface(selected).querySelector('[part="indicator"]'));
    },
  );
});

test('S2: Stepper and Timeline retain their ordered, managed slot content', async () => {
  await checkModes(
    '<ki-stepper><ki-step state="done"><a href="/overview">Overview</a></ki-step><ki-step state="current">Details</ki-step></ki-stepper>',
    'ki-stepper',
    (host) => {
      assert.equal(host.querySelectorAll('ki-step[slot]').length, 2);
      assert.equal(host.querySelector('a')?.textContent, 'Overview');
    },
  );
  await checkModes(
    '<ki-timeline><ki-timeline-item datetime="2026-01-02">Later</ki-timeline-item><ki-timeline-item datetime="2026-01-01">Earlier</ki-timeline-item></ki-timeline>',
    'ki-timeline',
    (host) => {
      assert.equal(host.querySelectorAll('ki-timeline-item[slot]').length, 2);
    },
  );
});
