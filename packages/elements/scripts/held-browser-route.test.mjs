import assert from 'node:assert/strict';
import { it } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { holdBrowserRoute } from './held-browser-route.ts';

const origin = 'https://example.test';

/**
 * A page whose route answers in-page fetches once interception is active.
 * `interceptsAfter` is how many fetches reach the server before it does.
 */
function aPage({ interceptsAfter = 0, onUnroute = () => undefined } = {}) {
  const page = {
    handler: undefined,
    matcher: undefined,
    fetches: 0,
    async route(matcher, handler) {
      page.matcher = matcher;
      page.handler = handler;
    },
    async unroute(matcher, handler) {
      assert.equal(matcher, page.matcher);
      assert.equal(handler, page.handler);
      onUnroute();
    },
    async evaluate(_fetch, [path, header]) {
      page.fetches += 1;
      if (page.fetches <= interceptsAfter) return false;
      const url = new URL(path, origin);
      if (!page.matcher(url)) return false;
      let headers = {};
      await page.handler({
        request: () => ({ url: () => url.href }),
        async fulfill(response) {
          headers = response.headers;
        },
      });
      return header in headers;
    },
    isClosed: () => false,
  };
  return page;
}

it('keeps the route registered until the intercepted request has resumed', async () => {
  const resumed = Promise.withResolvers();
  const continued = Promise.withResolvers();
  let removed = false;
  const page = aPage({
    onUnroute: () => {
      removed = true;
    },
  });
  const hold = await holdBrowserRoute(page, /example\.js/u);
  assert.equal(hold.requested, false);
  const request = page.handler({
    request: () => ({ url: () => `${origin}/example.js` }),
    async continue() {
      continued.resolve();
      await resumed.promise;
      assert.equal(removed, false);
    },
  });
  assert.equal(await hold.started, `${origin}/example.js`);
  assert.equal(hold.requested, true);
  const release = hold.release();
  await continued.promise;
  assert.equal(removed, false);
  resumed.resolve();
  await Promise.all([release, request]);
  assert.equal(removed, true);
});

it('resolves only once the browser intercepts its route, and the probe is not a held request', async () => {
  const page = aPage({ interceptsAfter: 2 });
  const hold = await holdBrowserRoute(page, /example\.js/u);
  assert.equal(page.fetches, 3);
  assert.equal(hold.requested, false);
  assert.equal(page.matcher(new URL(`${origin}/example.js`)), true);
  assert.equal(page.matcher(new URL(`${origin}/other.js`)), false);
});

it('drains other requests before it reports a failed continuation', async () => {
  const pending = Promise.withResolvers();
  const started = Promise.withResolvers();
  const failure = new Error('continuation failed');
  let removed = false;
  const page = aPage({
    onUnroute: () => {
      removed = true;
    },
  });
  const hold = await holdBrowserRoute(page, /example/u);
  const request = () => ({ url: () => `${origin}/module.js` });
  const failed = page.handler({
    request,
    async continue() {
      throw failure;
    },
  });
  const continuing = page.handler({
    request,
    async continue() {
      started.resolve();
      await pending.promise;
    },
  });
  const release = assert.rejects(hold.release(), failure);
  await Promise.all([started.promise, failed]);
  await setImmediate();
  assert.equal(removed, false);
  pending.resolve();
  await Promise.all([release, continuing]);
  assert.equal(removed, true);
});
