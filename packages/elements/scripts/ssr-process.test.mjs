// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const renderer = new URL('../dist/hydrate/index.mjs', import.meta.url).href;

test('S14: every documented example renders as a document and fragment', (t) => {
  const script = fileURLToPath(new URL('ssr-example-acceptance.mjs', import.meta.url));
  const counts = execFileSync(process.execPath, ['--unhandled-rejections=strict', script], {
    timeout: 60_000,
    encoding: 'utf8',
    stdio: 'pipe',
  });
  t.diagnostic(counts.trim());
});

test('S2: scoped form rendering leaves concurrent requests and timers responsive', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      import { renderToString } from ${JSON.stringify(renderer)};
      for (const [tag, mode] of [
        ['ki-input', 'scoped'],
        ['ki-textarea', { default: 'declarative-shadow-dom', scoped: ['ki-textarea'] }],
      ]) {
        let ticks = 0;
        const timer = setInterval(() => ticks++, 1);
        const start = performance.now();
        try {
          const [{ html }, badge] = await Promise.all([
            renderToString('<' + tag + ' label="Notes"></' + tag + '>', {
              fullDocument: false, serializeShadowRoot: mode, removeUnusedStyles: false,
              beforeHydrate: () => new Promise(resolve => setTimeout(resolve, 5)),
            }),
            renderToString('<ki-badge>Ready</ki-badge>', { fullDocument: false }),
          ]);
          assert.match(html, new RegExp('sc-' + tag + '-h'));
          assert.match(badge.html, /Ready/u);
          assert.ok(performance.now() - start < 200, tag + ' exceeded 200 ms');
          assert.ok(ticks > 0, 'timer did not run during scoped rendering');
        } finally {
          clearInterval(timer);
        }
      }
      `,
    ],
    { timeout: 2_000, stdio: 'pipe' },
  );
});

test('S14: the SSR subprocess serves another request after a scheduled render failure', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
    import assert from 'node:assert/strict';
    import { renderToString } from ${JSON.stringify(renderer)};
    const options = { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom', removeUnusedStyles: false };
    await assert.rejects(renderToString('<ki-badge>Fail</ki-badge>', {
      ...options,
      beforeHydrate(document) {
        // Force a failure in Stencil's scheduled render, after the request
        // has passed the synchronous beforeHydrate boundary.
        const host = document.querySelector('ki-badge');
        Object.defineProperty(host, 'classList', {
          get() { throw new Error('injected render failure'); },
        });
      },
    }), /injected render failure/u);
    assert.match((await renderToString('<ki-badge>Still serving</ki-badge>', options)).html, /Still serving/u);
  `,
    ],
    { timeout: 10_000, stdio: 'pipe' },
  );
});

test('S14: a scoped authored query keeps nested links and existing attributes distinct', async () => {
  const { renderToString } = await import(renderer);
  const { html } = await renderToString(
    '<ki-link data-ki-ssr-scope="authored"><a href="/docs">Docs</a><span><a href="/nested">Nested</a></span></ki-link>',
    {
      fullDocument: false,
      beforeHydrate(document) {
        const host = document.querySelector('ki-link');
        assert.equal(host.querySelector(':scope > a').getAttribute('href'), '/docs');
        assert.equal(host.querySelectorAll(':scope > a').length, 1);
        assert.equal(host.querySelector(':scope > a[href="/nested"]'), null);
        assert.equal(host.getAttribute('data-ki-ssr-scope'), 'authored');
      },
    },
  );
  assert.match(html, /href="\/docs">Docs<\/a>/u);
  assert.doesNotMatch(html, /data-ki-ssr-scope-x/u);
});

test('S14: matches anchors scope to the element being tested', async () => {
  const { renderToString } = await import(renderer);
  await renderToString('<main><span class="nested">Example</span></main>', {
    beforeHydrate(document) {
      const nested = document.querySelector('.nested');
      assert.equal(nested.matches(':scope.nested'), true);
      assert.equal(nested.matches(':scope .nested'), false);
      assert.equal(nested.hasAttribute('data-ki-ssr-scope'), false);
    },
  });
});

test('S14: the published renderer leaves process state and listeners untouched across requests', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
      import assert from 'node:assert/strict';
      const state = () => ({
        globals: Reflect.ownKeys(globalThis),
        processKeys: Reflect.ownKeys(process),
        listeners: Object.fromEntries(process.eventNames().map((name) => [name, process.rawListeners(name)])),
        rejectionCount: process.listenerCount('unhandledRejection'),
      });
      const before = state();
      const { renderToString } = await import(${JSON.stringify(renderer)});
      await renderToString('<ki-badge>Ready</ki-badge>');
      const afterSuccess = state();
      assert.equal(afterSuccess.rejectionCount, before.rejectionCount);
      assert.deepEqual(afterSuccess, before);
      await assert.rejects(renderToString('<ki-badge>Fail</ki-badge>', {
        beforeHydrate() { throw new Error('Rejected request'); },
      }), /Rejected request/u);
      assert.match((await renderToString('<ki-badge>Still serving</ki-badge>')).html, /Still serving/u);
      assert.deepEqual(state(), before);
    `,
    ],
    { timeout: 10_000, stdio: 'pipe' },
  );
});
