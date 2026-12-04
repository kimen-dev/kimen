import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { ssrBadgePilot } from './ssr-browser-command.ts';
import { readBadgeArtifact } from './ssr-fixture-inputs.ts';

test('the delayed pilot rejects registration that happens during the native click', async () => {
  const ignored = () => undefined;
  const completed = () => Promise.resolve();
  let registered = false;
  let sentinel = 'Awaiting enhancement';
  let destination = '';
  const fixtureUrl = 'http://localhost/__kimen_ssr__/badge';
  const badge = { hasAttribute: () => !registered };
  const locator = {
    ariaSnapshot: async () => 'Ready',
    elementHandle: async () => badge,
    evaluate: async (callback, previous) =>
      runInNewContext(`(${callback})(badge, previous)`, {
        badge,
        previous,
        getComputedStyle: () => ({
          display: 'flex',
          backgroundColor: 'green',
          color: 'white',
          fontSize: '12px',
          blockSize: '20px',
        }),
      }),
    getAttribute: async () => (registered ? null : '1'),
    textContent: async () => sentinel,
    waitFor: completed,
  };
  const fixture = {
    evaluate: async (callback) =>
      runInNewContext(`(${callback})()`, {
        customElements: { get: () => (registered ? Object : undefined) },
        document: {
          getElementById: () => ({ textContent: sentinel }),
          querySelector: () => badge,
        },
      }),
    getByRole: () => ({
      click: async () => {
        sentinel = 'Enhanced';
        registered = true;
        destination = '#details';
      },
    }),
    goto: async () => ({ ok: () => true }),
    locator: () => locator,
    on: ignored,
    route: completed,
    url: () => fixtureUrl + destination,
    waitForFunction: completed,
    waitForURL: completed,
  };
  const page = {
    url: () => 'http://localhost',
    context: () => ({
      browser: () => ({
        newContext: async () => ({
          newPage: async () => fixture,
          close: completed,
        }),
      }),
    }),
  };

  await assert.rejects(ssrBadgePilot({ page }, 'delayed'), /after the native action/u);
});

test('fixture artifacts require the current source hash', () => {
  const page = { html: '<ki-badge>Ready</ki-badge>', script: 'fixture script' };
  const encoded = JSON.stringify({ ...page, inputHash: 'old-inputs' });
  assert.throws(() => readBadgeArtifact(encoded, 'new-inputs'), /Stale SSR badge fixture/u);
  assert.throws(
    () => readBadgeArtifact(JSON.stringify(page), 'new-inputs'),
    /Stale SSR badge fixture/u,
  );
  assert.deepEqual(readBadgeArtifact(encoded, 'old-inputs'), page);
});
