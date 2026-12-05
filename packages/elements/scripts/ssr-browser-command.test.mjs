import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

import { createFragment } from '@stencil/core/mock-doc';

import { ssrBadgePilot, ssrFixturePlugin, ssrForm } from './ssr-browser-command.ts';
import { badgeInputHash, readBadgeArtifact } from './ssr-fixture-inputs.ts';
import { SSR_ARTIFACT, badgeDocument, browserFixtures } from './ssr-fixtures.ts';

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
    addInitScript: completed,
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

test('a prepared fixture survives generated changes and expires on a source edit', (context) => {
  const workspace = mkdtempSync(join(tmpdir(), 'kimen-ssr-fixture-inputs-'));
  context.after(() => rmSync(workspace, { recursive: true, force: true }));
  const write = (file, contents) => {
    const target = join(workspace, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, contents);
  };
  const badgeSource = 'packages/elements/src/components/ki-badge/ki-badge.css';
  const badgeTokens = 'packages/tokens/dist/css/ki-badge.css';
  write('package.json', '{}');
  write('packages/elements/package.json', '{}');
  write('tsconfig.base.json', '{}');
  write('pnpm-lock.yaml', 'lockfileVersion: "9.0"');
  write('packages/elements/src/components.d.ts', '// generated declarations');
  write('packages/tokens/dist/css/core.css', '/* generated tokens */');
  write(badgeTokens, '/* generated badge CSS */');
  write(badgeSource, ':host { display: inline-flex; }');
  write(
    SSR_ARTIFACT,
    JSON.stringify({
      html: '<ki-badge>Ready</ki-badge>',
      script: 'fixture script',
      inputHash: badgeInputHash(workspace),
    }),
  );

  const configure = () =>
    ssrFixturePlugin(workspace).configureServer({ middlewares: { use: () => undefined } });
  assert.doesNotThrow(configure);
  write(
    'pnpm-lock.yaml',
    'lockfileVersion: "9.0"\npackageManagerDependencies: { "@pnpm/exe": "12.24.0" }',
  );
  assert.doesNotThrow(configure);
  write('packages/elements/src/components.d.ts', '// regenerated declarations');
  write(badgeTokens, '/* regenerated badge CSS */');
  write('reports/cache/example', 'cache content');
  assert.doesNotThrow(configure);

  write(badgeSource, ':host { display: block; }');
  assert.throws(configure, /Stale SSR badge fixture/u);
});

test('the SSR badge is between explicit tab stops and its native link stays outside them', () => {
  const main = createFragment(badgeDocument).querySelector('main');
  assert.ok(main);
  const badge = main.querySelector('ki-badge');
  assert.ok(badge);
  const previous = badge.previousElementSibling;
  const next = badge.nextElementSibling;
  assert.equal(previous?.tagName, 'BUTTON');
  assert.equal(previous.getAttribute('tabindex'), '0');
  assert.equal(next?.tagName, 'BUTTON');
  assert.equal(next.getAttribute('tabindex'), '0');
  const link = main.querySelector('a[href="#details"]');
  assert.ok(link);
  assert.equal(link.getAttribute('tabindex'), '-1');
});

test('S17: a late enhancement overwrite is still observable in the form sample', async () => {
  const field = { value: 'Original', selectionStart: 0, selectionEnd: 0 };
  const check = { checked: false };
  const nested = { hasAttribute: () => false };
  const waitForLateEffect = async () => {
    await Promise.resolve();
    field.value = 'Late overwrite';
  };
  const run = (node) => async (callback, original) =>
    runInNewContext(`(${callback})(node, original)`, {
      node,
      original,
      document: { activeElement: field },
      FormData: class {
        entries() {
          return [['topic', field.value]];
        }
      },
    });
  const locators = {
    '#ready': { waitFor: waitForLateEffect },
    '#field': {
      elementHandle: async () => field,
      fill: async (value) => {
        field.value = value;
      },
      evaluate: run(field),
    },
    '#check': {
      elementHandle: async () => check,
      click: async () => {
        check.checked = true;
      },
      evaluate: run(check),
    },
    '#form': { evaluate: run({}) },
    '#nested': {
      elementHandle: async () => nested,
      and: () => ({ waitFor: waitForLateEffect }),
      evaluate: run(nested),
    },
    '#script-sentinel': { textContent: async () => 'Awaiting enhancement' },
  };
  field.setSelectionRange = (start, end) => {
    field.selectionStart = start;
    field.selectionEnd = end;
  };
  const fixture = {
    goto: async () => ({ ok: () => true }),
    locator: (selector) => locators[selector],
    on: () => undefined,
    route: async () => undefined,
    waitForFunction: async () => undefined,
  };
  const page = {
    url: () => 'http://localhost',
    context: () => ({
      browser: () => ({
        newContext: async () => ({ newPage: async () => fixture, close: async () => undefined }),
      }),
    }),
  };
  const result = await ssrForm({ page }, 'delayed', {
    name: 'form',
    ready: '#ready',
    nested: '#nested',
    form: '#form',
    text: '#field',
    check: '#check',
  });
  assert.equal(result.field.value, 'Late overwrite');
  assert.equal(result.values[0][1], 'Late overwrite');
});

test('S18: browser config refuses to serve an unprepared SSR fixture', (context) => {
  const workspace = mkdtempSync(join(tmpdir(), 'kimen-ssr-unprepared-'));
  context.after(() => rmSync(workspace, { recursive: true, force: true }));
  assert.throws(
    () => ssrFixturePlugin(workspace).configureServer({ middlewares: { use: () => undefined } }),
    /Prepare the built SSR fixtures/u,
  );
});

test('S17: the textarea fixture registers a direct custom element without lazy methods', async () => {
  const script = browserFixtures.textarea.registration.replace(/^import [^\n]+\n/u, '');
  const sentinel = { textContent: '' };
  const host = {};
  await runInNewContext(`(async () => {${script}})()`, {
    defineCustomElements: async () => undefined,
    document: { getElementById: () => sentinel, querySelector: () => host },
  });
  assert.equal(sentinel.textContent, 'Enhanced');
});
