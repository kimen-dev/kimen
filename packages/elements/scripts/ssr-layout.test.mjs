// @spec:309-web-ssr-progressive-enhancement
// @spec:234-ki-calendar
// @spec:223-ki-app-shell
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';
import { trackBrowserCalls } from './ssr-browser-apis.mjs';
import { documentedExamples } from './ssr-example-fixtures.mjs';
import { subdivisionWeek } from './ssr-markup.mjs';

test('234 S2 S3 S14: a cold server with no locale week info includes the first day and its event', async (t) => {
  const locale = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  assert.ok(locale);
  t.after(() => Object.defineProperty(Intl, 'Locale', locale));
  Reflect.deleteProperty(Intl, 'Locale');

  const { html } = await renderToString(subdivisionWeek, {
    fullDocument: false,
    serializeShadowRoot: 'declarative-shadow-dom',
  });
  const calendar = createFragment(html).querySelector('ki-calendar template').content;
  assert.equal(
    calendar.querySelector('[role="columnheader"]').getAttribute('aria-label'),
    'Sunday',
  );
  const grid = calendar.querySelector('[role="grid"]');
  const firstDay = grid.querySelector('[role="gridcell"]');
  assert.equal(firstDay.getAttribute('data-date'), '2026-11-15');
  assert.match(firstDay.querySelector('button').getAttribute('aria-label'), /Release/u);
  assert.equal(grid.querySelector('[data-date="2026-11-22"]'), null);
});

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

test('223 S13: server markup with aside content includes the aside region without the attribute', async () => {
  const { html } = await renderToString(
    `<ki-app-shell label="Incidents">
      <header slot="header">Incidents</header>
      <main id="main" tabindex="-1"><h1>Incidents</h1></main>
      <div slot="aside">INC-42</div>
    </ki-app-shell>`,
    { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom' },
  );
  const shell = createFragment(html).querySelector('ki-app-shell');
  assert.equal(shell.hasAttribute('aside'), false);
  const root = shell.querySelector('template').content;
  const aside = root.querySelector('[part="aside"]');
  assert.ok(aside);
  assert.equal(aside.getAttribute('aria-label'), 'Related content');
  assert.ok(aside.querySelector('slot[name="aside"]'));
  assert.ok(root.querySelector('[part="frame"]').classList.contains('has-aside'));

  const { html: bare } = await renderToString(
    '<ki-app-shell><header slot="header">Incidents</header><main id="main"></main></ki-app-shell>',
    { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom' },
  );
  const empty = createFragment(bare).querySelector('ki-app-shell template').content;
  assert.equal(empty.querySelector('[part="aside"]'), null);
});
