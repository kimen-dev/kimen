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
