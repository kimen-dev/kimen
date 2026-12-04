// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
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

const examples = inventory.components.flatMap((component) =>
  Object.values(component.usage).flatMap((usage) =>
    [...usage.matchAll(/```html[^\n]*\n([\s\S]*?)```/giu)].map((match) => [
      component.tag,
      match[1],
    ]),
  ),
);
const native = `<main><h1>Settings</h1><nav aria-label="Settings"><ol><li>Account</li></ol></nav>
  <article><h2>Account</h2><section><h3>Preferences</h3><div><h4>Language</h4>
  <p><strong>English</strong> is the <em>default</em>.</p><img src="/status.svg" alt="Enabled"></div>
  </section></article><aside>Changes are saved automatically.</aside>
  <table><caption>Preferences</caption><thead><tr><th>Label</th></tr></thead>
  <tbody><tr><td>Topic</td></tr></tbody></table></main>`;

function containsOpeningTag(markup, tag) {
  const opening = `<${tag}`;
  for (
    let start = markup.indexOf(opening);
    start !== -1;
    start = markup.indexOf(opening, start + 1)
  ) {
    const next = markup[start + opening.length];
    if (next !== undefined && /[\s>/]/u.test(next)) return true;
  }
  return false;
}

const fixtures = [...tags].map((tag) => {
  const authored = examples.find(([owner, html]) => owner === tag && containsOpeningTag(html, tag));
  const shared = authored ?? examples.find(([, html]) => containsOpeningTag(html, tag));
  const markup = tag.startsWith('ki-') ? shared?.[1] : native;
  if (!markup || !containsOpeningTag(markup, tag))
    throw new Error(`Missing a realistic SSR example for ${tag}`);
  return [tag, markup];
});

test('SSR fixtures match literal opening tag names with a tag boundary', () => {
  assert.equal(containsOpeningTag('<ki-foo.bar id="demo">', 'ki-foo.bar'), true);
  assert.equal(containsOpeningTag('<ki-foo-bar>', 'ki-foo.bar'), false);
  assert.equal(containsOpeningTag('<ki-badge-group><ki-badge/>', 'ki-badge'), true);
  assert.equal(containsOpeningTag('<ki-badge-group></ki-badge>', 'ki-badge'), false);
  assert.equal(containsOpeningTag('<ki-badge', 'ki-badge'), false);
});

test('S14: every catalog and published element example renders as a document and fragment', () => {
  execFileSync(
    process.execPath,
    [
      '--unhandled-rejections=strict',
      '--input-type=module',
      '-e',
      `
    import assert from 'node:assert/strict';
    import { readFileSync } from 'node:fs';
    import { renderToString } from ${JSON.stringify(renderer)};
    ${containsOpeningTag.toString()}
    const options = { fullDocument: false, serializeShadowRoot: 'declarative-shadow-dom', removeUnusedStyles: false, timeout: 500 };
    const fixtures = JSON.parse(readFileSync(0, 'utf8'));
    const failures = [];
    for (const [tag, markup] of fixtures) {
      for (const fullDocument of [true, false]) {
        const input = fullDocument ? '<!doctype html><html lang="en"><head><title>Settings</title></head><body>' + markup + '</body></html>' : markup;
        try {
          const result = await renderToString(input, { ...options, fullDocument });
          assert.deepEqual(result.diagnostics, []);
          assert.ok(containsOpeningTag(result.html, tag), tag);
          if (tag.startsWith('ki-')) assert.ok(result.components.some((component) => component.tag === tag), tag);
        } catch (error) {
          const reasons = error.errors?.map(({ messageText }) => messageText.split('\\n')[0]) ?? [error.message];
          failures.push(tag + (fullDocument ? ' document: ' : ' fragment: ') + [...new Set(reasons)].join(' | '));
        }
      }
    }
    assert.equal(failures.join('\\n'), '', 'Every documented example must render without diagnostics');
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
    { timeout: 45_000, stdio: 'pipe', input: JSON.stringify(fixtures) },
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
