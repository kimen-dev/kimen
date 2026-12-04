// @spec:309-web-ssr-progressive-enhancement
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const inventory = JSON.parse(
  readFileSync(new URL('../generated/docs.json', import.meta.url), 'utf8'),
);
// Read the committed catalog inventory without depending on a downstream build.
const catalogSource = new URL('../../catalog/src/generated/catalog-structure.ts', import.meta.url);
const { catalogStructure } = await import(catalogSource.href);
const tags = new Set([
  ...inventory.components.map(({ tag }) => tag),
  ...Object.keys(catalogStructure.components),
]);
const renderer = new URL('../dist/hydrate/index.mjs', import.meta.url).href;

test('S14: every component has an SSR request boundary and the process continues after a failed request', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
    import assert from 'node:assert/strict';
    import { renderToString } from ${JSON.stringify(renderer)};
    const options = { fullDocument: false, removeUnusedStyles: false, timeout: 500 };
    const fixtures = new Map([
      ['ki-tooltip', '<ki-tooltip label="Help"><button>Help</button></ki-tooltip>'],
      ['ki-popover', '<ki-popover for="trigger" label="Details"><p>Details</p></ki-popover>'],
      ['ki-button-group', '<ki-button-group label="Actions"><ki-button>Save</ki-button></ki-button-group>'],
      ['img', '<img alt="Status">'],
      ['li', '<ol><li>Settings</li></ol>'],
    ]);
    const table = '<table><caption>Settings</caption><thead><tr><th>Label</th></tr></thead><tbody><tr><td>Topic</td></tr></tbody></table>';
    for (const tag of ['caption', 'table', 'tbody', 'td', 'th', 'thead', 'tr']) fixtures.set(tag, table);
    for (const tag of ${JSON.stringify([...tags])}) {
      const markup = fixtures.get(tag) ?? '<' + tag + '></' + tag + '>';
      const custom = tag.startsWith('ki-');
      try {
        const result = await renderToString(markup, options);
        if (custom) assert.ok(result.components.some((component) => component.tag === tag), tag);
        else assert.match(result.html, new RegExp('<' + tag + '(?:[ >])', 'u'), tag);
      } catch (error) {
        if (!custom || fixtures.has(tag)) throw error;
        // Pattern lots own the remaining first-render diagnostics.
        assert.ok(error instanceof AggregateError && error.errors.length > 0, tag);
      }
    }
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
    { timeout: 45_000, stdio: 'pipe' },
  );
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
