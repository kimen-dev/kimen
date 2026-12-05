// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S18: calendar chevrons derive inherited direction through CSS', async () => {
  for (const dir of ['ltr', 'rtl']) {
    const { html } = await renderToString(
      `<main dir="${dir}"><ki-calendar date="2026-12-05"></ki-calendar></main>`,
      { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom' },
    );
    const root = createFragment(html).querySelector('ki-calendar template').content;
    const chevrons = root.querySelectorAll('ki-icon');
    assert.deepEqual(
      chevrons.map((icon) =>
        icon.querySelector('template').content.querySelector('path').getAttribute('d'),
      ),
      ['m15 18-6-6 6-6', 'm9 18 6-6-6-6'],
    );
    assert.match(
      root.querySelector('style').textContent,
      /\.directional:dir\(rtl\)\s*\{[^}]*scale:\s*-1 1/u,
    );
  }
});
