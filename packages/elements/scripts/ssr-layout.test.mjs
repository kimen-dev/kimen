// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToString } from '../dist/hydrate/index.mjs';
import { trackBrowserCalls } from './ssr-browser-apis.mjs';
import { documentedExamples } from './ssr-example-fixtures.mjs';

for (const tag of [
  'ki-app-shell',
  'ki-calendar',
  'ki-conversation',
  'ki-counter',
  'ki-fab',
  'ki-lightbox',
  'ki-mobile-nav',
  'ki-scroller',
  'ki-show-more',
  'ki-tabs',
  'ki-top-nav',
  'ki-workflow',
]) {
  test(`S14: ${tag} renders its documented layout without measuring in SSR`, async () => {
    const example = documentedExamples.find(
      ({ name, markup }) =>
        name.includes(`/${tag}/usage/examples.md`) &&
        (tag !== 'ki-fab' || markup.includes('collapse-on-scroll')) &&
        (tag !== 'ki-counter' || markup.includes('<ki-counter for=')),
    );
    assert.ok(example, tag);
    const calls = new Set();
    const restores = [];
    try {
      const result = await renderToString(example.markup, {
        fullDocument: false,
        serializeShadowRoot: 'declarative-shadow-dom',
        beforeHydrate(document) {
          trackBrowserCalls(document, calls, restores);
        },
      });
      assert.deepEqual(result.diagnostics, []);
      assert.deepEqual([...calls], []);
    } finally {
      for (const restore of restores.reverse()) restore();
    }
  });
}
