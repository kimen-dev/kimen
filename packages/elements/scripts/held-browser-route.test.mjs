import assert from 'node:assert/strict';
import { it } from 'node:test';
import { holdBrowserRoute } from './held-browser-route.ts';

it('keeps the route registered until the intercepted request has resumed', async () => {
  const pattern = /example/u;
  const resumed = Promise.withResolvers();
  const continued = Promise.withResolvers();
  let handler;
  let removed = false;
  const hold = await holdBrowserRoute(
    {
      async route(match, callback) {
        assert.equal(match, pattern);
        handler = callback;
      },
      async unroute(match, callback) {
        assert.equal(match, pattern);
        assert.equal(callback, handler);
        removed = true;
      },
    },
    pattern,
  );
  assert.equal(hold.requested, false);
  const request = handler({
    request: () => ({ url: () => 'https://example.test/module.js' }),
    async continue() {
      continued.resolve();
      await resumed.promise;
      assert.equal(removed, false);
    },
  });
  assert.equal(await hold.started, 'https://example.test/module.js');
  assert.equal(hold.requested, true);
  const release = hold.release();
  await continued.promise;
  assert.equal(removed, false);
  resumed.resolve();
  await Promise.all([release, request]);
  assert.equal(removed, true);
});
