// @spec:309-web-ssr-progressive-enhancement
// @spec:009-ki-card
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import { flattenedTree, treeDifference } from './ssr-composed-tree.mjs';

test('S2: a relocated Card header link receives its own slot styles', async () => {
  const { Window } = await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  );
  const window = new Window();
  try {
    const { html } = await renderToString(
      '<ki-card><a slot="header" href="/projects">Projects</a><a href="/overview">Overview</a></ki-card>',
      { fullDocument: false, serializeShadowRoot: 'scoped', removeUnusedStyles: false },
    );
    window.document.body.innerHTML = html;
    const header = window.document.querySelector('a[href="/projects"]');
    const body = window.document.querySelector('a[href="/overview"]');
    assert.equal(window.getComputedStyle(header).fontWeight, 'bold');
    assert.notEqual(window.getComputedStyle(body).fontWeight, 'bold');
    assert.match(
      window.document.querySelector('style').textContent,
      /a\[href\][^{]*::after\s*\{[^}]*position:\s*absolute/u,
    );
  } finally {
    await window.happyDOM.close();
  }
});

test('S2: a separating space next to inline content is part of the composed text', () => {
  const dsd = createFragment(
    '<x-host><template shadowrootmode="open"><slot></slot></template>Save <b>now</b></x-host>',
  );
  const withoutSpace = createFragment('<x-host>Save<b>now</b></x-host>');
  assert.ok(treeDifference(flattenedTree(dsd), flattenedTree(withoutSpace)));
});
