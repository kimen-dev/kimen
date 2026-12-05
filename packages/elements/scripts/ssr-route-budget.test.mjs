// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { htmlGrowthCeiling, referenceRouteHtmlBaseline } from './ssr-policy.mjs';

const baselines = new URL(
  '../../../specs/309-web-ssr-progressive-enhancement/baselines.json',
  import.meta.url,
);

test('S16: the ten-component HTML ceiling is based on a final diagnostic-free response', async () => {
  const { releaseBuild } = JSON.parse(await readFile(baselines, 'utf8'));
  const route = releaseBuild.html.referenceRoute['1'];
  assert.deepEqual(referenceRouteHtmlBaseline(route), route.delivery.bytes);
  assert.throws(() => referenceRouteHtmlBaseline({ ...route, status: 'provisional' }), /final/u);
  assert.throws(
    () => referenceRouteHtmlBaseline({ ...route, dsd: { diagnostics: ['Render failed'] } }),
    /diagnostic-free/u,
  );
  assert.equal(htmlGrowthCeiling(100), 105);
  assert.equal(htmlGrowthCeiling(101), 106);
  assert.equal(route.status, 'final');
  assert.deepEqual(route.dsd.diagnostics, []);
  for (const encoding of ['raw', 'gzip', 'brotli']) {
    assert.ok(Number.isSafeInteger(route.dsd.bytes[encoding]) && route.dsd.bytes[encoding] > 0);
  }
});
