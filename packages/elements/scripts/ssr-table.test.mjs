// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import { referenceRoute } from './ssr-markup.mjs';

test('S16: native table rows remain visible and styled in a document and a fragment', async () => {
  for (const fullDocument of [true, false]) {
    const { html } = await renderToString(referenceRoute, {
      fullDocument,
      removeUnusedStyles: false,
    });
    const output = createFragment(html);
    const table = output.querySelector('ki-table > table');
    assert.ok(table);
    assert.equal(table.hasAttribute('hidden'), false);
    assert.equal(table.querySelector('tbody > tr > td')?.textContent, 'Language');
    assert.match(html, /<style data-ki-ssr-table[^>]*>[^<]*ki-table/u);
  }
  const { html } = await renderToString(
    '<ki-table><table hidden><tbody><tr><td>Private</td></tr></tbody></table></ki-table>',
    { fullDocument: false },
  );
  assert.equal(createFragment(html).querySelector('table')?.hasAttribute('hidden'), true);
});

test('S16: serving a native table adds no light-DOM slot relocation runtime to client bundles', async () => {
  const runtime = await readFile(
    new URL('../dist/components/stencil-client.js', import.meta.url),
    'utf8',
  );
  assert.ok(!/\bslotRelocation:\s*true/u.test(runtime));
});

test('S16: selectable and busy tables preserve authored records before upgrade', async () => {
  for (const fullDocument of [true, false]) {
    const { html } = await renderToString(
      `<ki-table selectable><table><thead><tr><th>Setting</th></tr></thead>
      <tbody><tr data-key="language"><td>Language</td></tr></tbody></table></ki-table>
      <ki-table loading><table aria-busy="false"><tbody><tr><td>Region</td></tr></tbody></table></ki-table>`,
      { fullDocument, removeUnusedStyles: false },
    );
    const tree = createFragment(html);
    assert.equal(
      tree.querySelector('ki-table[selectable] table tr[data-key]')?.textContent?.trim(),
      'Language',
    );
    assert.equal(tree.querySelector('ki-table[loading] table')?.getAttribute('aria-busy'), 'true');
    assert.equal(tree.querySelector('ki-table[loading] table td')?.textContent, 'Region');
    assert.equal(tree.querySelectorAll('ki-checkbox, .ki-table-placeholder').length, 0);
    assert.match(html, /border-spacing:\s*0/u);
  }
});
