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

test('S18: chart direction inherits through CSS and Sparkline keeps the same plot coordinates', async () => {
  const specimens = [];
  for (const dir of ['ltr', 'rtl']) {
    const { html } = await renderToString(
      `<main dir="${dir}"><ki-sparkline label="Trend" values="3,7,1"></ki-sparkline>
      <ki-chart heading="Counts" type="line"></ki-chart></main>`,
      {
        fullDocument: false,
        serializeShadowRoot: 'declarative-shadow-dom',
        beforeHydrate(document) {
          Object.assign(document.querySelector('ki-chart'), {
            data: {
              rows: [
                { x: 1, y: 2 },
                { x: 2, y: 4 },
              ],
            },
            x: { field: 'x', type: 'quantitative' },
            y: { field: 'y', type: 'quantitative' },
          });
        },
      },
    );
    const document = createFragment(html);
    const spark = document.querySelector('ki-sparkline template').content;
    assert.match(
      spark.querySelector('style').textContent,
      /:host\(:dir\(rtl\)\)\s+svg\s*\{[^}]*scale:\s*-1 1/u,
    );
    specimens.push(spark.querySelector('path.line').getAttribute('d'));
    const chart = document.querySelector('ki-chart template').content;
    const plot = chart.querySelector('svg');
    assert.ok(plot, 'The fixture must render the chart SVG');
    assert.equal(plot.hasAttribute('direction'), false);
  }
  assert.equal(specimens[0], specimens[1]);
});

test('S13: ranked destinations are native tab stops before hydration', async () => {
  const { html } = await renderToString('<ki-chart type="bar-list"></ki-chart>', {
    fullDocument: false,
    serializeShadowRoot: 'declarative-shadow-dom',
    beforeHydrate(document) {
      Object.assign(document.querySelector('ki-chart'), {
        data: { rows: [{ name: 'Search', value: 23, url: '/search' }] },
        x: { field: 'name', type: 'nominal' },
        y: { field: 'value', type: 'quantitative' },
        hrefField: { field: 'url' },
      });
    },
  });
  const root = createFragment(html).querySelector('ki-chart template').content;
  const link = root.querySelector('a[href="/search"]');
  assert.ok(link, 'The fixture must render the ranked link');
  assert.equal(link.hasAttribute('tabindex'), false);
  assert.equal(root.querySelector('[part="plot"]').hasAttribute('tabindex'), false);
});
