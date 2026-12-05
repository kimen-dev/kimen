// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  assertSsrMatrix,
  SSR_MATRIX_TIMEOUT,
} from '../../elements/scripts/ssr-example-acceptance.mjs';
import { inProcessNext } from './fixtures/next/in-process.mjs';

test('S18: the compiled App Router page renders the open sources and citation', async () => {
  const fixture = process.env.KIMEN_NEXT_FIXTURE;
  assert.ok(fixture, 'Build the Next fixture before running the in-process request');
  const next = await inProcessNext(fixture);
  try {
    const response = await next.request('/');
    assert.equal(response.status, 200);
    assert.match(response.body, /<ki-sources\b[^>]*open[^>]*><template shadowrootmode="open"/u);
    assert.match(response.body, /<details\b(?=[^>]*part="disclosure")(?=[^>]*\bopen="")[^>]*>/u);
    assert.match(response.body, /<a\b[^>]*href="#details"[^>]*aria-label="Source 1: Evidence"/u);
    assert.match(response.body, /<a\b[^>]*part="source"[^>]*data-source-id="evidence"/u);
    assert.match(response.body, /<a id="safe-slot-url" href="\/details">Details<\/a>/u);
    assert.match(response.body, /<a id="blocked-slot-url">Unavailable<\/a>/u);
    assert.match(response.body, /<iframe id="blocked-slot-frame" title="Preview"><\/iframe>/u);
    assert.doesNotMatch(
      response.body,
      /BAILOUT_TO_CLIENT_SIDE_RENDERING|NEXT_HTTP_ERROR_FALLBACK/u,
    );
  } finally {
    await next.close();
  }
});

test('S14, S18: the transpiled route passes every documented example and metadata state', {
  timeout: SSR_MATRIX_TIMEOUT,
}, async (t) => {
  const fixture = process.env.KIMEN_NEXT_FIXTURE;
  assert.ok(fixture, 'Build the Next fixture before running the in-process request');
  const next = await inProcessNext(fixture);
  try {
    const counts = await assertSsrMatrix(async (requests) => {
      const response = await next.request('/ssr-matrix', {
        method: 'POST',
        body: JSON.stringify(requests),
      });
      assert.equal(response.status, 200, 'The compiled route must return batch results');
      return JSON.parse(response.body);
    });
    t.diagnostic(counts);
  } finally {
    await next.close();
  }
});
