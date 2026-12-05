// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderToString, tokenStylesheets } from '../dist/hydrate/index.mjs';
import { createFragment } from '@stencil/core/mock-doc';

import { PAGES } from './page-weight.mjs';
import { referenceRoute } from './ssr-markup.mjs';

const options = {
  fullDocument: false,
  serializeShadowRoot: 'declarative-shadow-dom',
  removeUnusedStyles: false,
};

test('S14: the published renderer rejects diagnostics even if Stencil returns HTML', async () => {
  await assert.rejects(
    renderToString('<ki-badge>Ready</ki-badge>', {
      ...options,
      beforeHydrate() {
        throw new Error('Rejected render');
      },
    }),
    (error) =>
      error instanceof AggregateError &&
      /Rejected render/u.test(error.message) &&
      error.errors.length === 1,
  );
});

test('S16: a complete production response supplies the mixed route and shadow-only token sheets', async () => {
  const result = await renderToString(referenceRoute, options);
  assert.deepEqual(result.diagnostics, []);
  const tags = result.components.map(({ tag }) => tag);
  for (const tag of PAGES.tenComponents.tags) assert.ok(tags.includes(tag), tag);
  assert.match(result.html, /<template shadowrootmode="open">.*<style/isu);
  assert.match(result.html, /<ki-icon\b/u);
  assert.ok(!referenceRoute.includes('<ki-icon'));
  const sheets = tokenStylesheets(tags);
  assert.equal(sheets[0], '@kimen/tokens/css/core');
  assert.equal(new Set(sheets).size, sheets.length);
  assert.ok(sheets.includes('@kimen/tokens/css/ki-icon'));
  assert.ok(tokenStylesheets(['ki-alert']).includes('@kimen/tokens/css/ki-icon'));
});

test('S19: empty, missing and false boolean attributes survive server rendering', async () => {
  const { html } = await renderToString(
    `
    <ki-input id="missing" label="Missing"></ki-input>
    <ki-input id="empty" label="Empty" disabled></ki-input>
    <ki-input id="false" label="False" disabled="false"></ki-input>
    <ki-toast id="default-on" duration="0">Default</ki-toast>
    <ki-toast id="override-off" duration="0" dismissible="false">Override</ki-toast>`,
    options,
  );
  const fragment = createFragment(html);
  for (const [id, disabled] of [
    ['missing', false],
    ['empty', true],
    ['false', false],
  ]) {
    const host = fragment.querySelector(`#${id}`);
    const field =
      host.shadowRoot?.querySelector('input') ??
      host.querySelector('template')?.content.querySelector('input');
    assert.ok(field, id);
    assert.equal(field.hasAttribute('disabled'), disabled, id);
  }
  assert.equal(fragment.querySelector('#default-on').getAttribute('dismissible'), '');
  assert.equal(fragment.querySelector('#override-off').getAttribute('dismissible'), 'false');
});

test('S16: transcript SSR displays loading and inline cues without fetching', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('SSR must never fetch');
  });
  const result = await renderToString(
    `<ki-transcript src="/media/demo.vtt"></ki-transcript>
    <ki-transcript src="/media/demo.vtt" segments='[{"start":0,"end":2,"text":"Inline cue"}]'></ki-transcript>`,
    options,
  );
  assert.equal(fetch.mock.callCount(), 0);
  assert.deepEqual(result.diagnostics, []);
  const [remote, inline] = createFragment(result.html).querySelectorAll('ki-transcript');
  const remotePanel = remote.querySelector('template').content;
  assert.equal(remotePanel.querySelector('[part="panel"]').getAttribute('aria-busy'), 'true');
  assert.match(remotePanel.querySelector('[role="status"]').textContent, /Loading transcript/u);
  assert.match(inline.querySelector('template').content.textContent, /Inline cue/u);
});

test('S14: declarative Filter Bar choices render without the browser registry', async () => {
  const { html, diagnostics, components } = await renderToString(
    `<ki-filter-bar label="Filter runs"
      filters='[{"key":"owner","label":"Owner","options":[{"value":"editor","label":"Editor"}]}]'
      time-ranges='[{"value":"all","label":"Any time"},{"value":"week","label":"Last 7 days"}]'
      value='{"owner":"editor"}' results="24"></ki-filter-bar>`,
    options,
  );
  assert.deepEqual(diagnostics, []);
  assert.ok(components.some(({ tag }) => tag === 'ki-segmented-control'));
  assert.match(html, /24 results/u);
});

for (const tag of ['ki-textarea', 'ki-prompt-input']) {
  test(`S16: ${tag} initializes from text, including whitespace and a leading newline`, async () => {
    for (const [attribute, expected] of [
      ['Original notes', 'Original notes'],
      ['&#10;&#9; ', '\n\t '],
    ]) {
      const { html } = await renderToString(
        `<${tag} label="Notes" value="${attribute}"></${tag}>`,
        options,
      );
      const field = createFragment(html)
        .querySelector(`${tag} template`)
        .content.querySelector('textarea');
      assert.equal(field.textContent, expected);
      assert.ok(!field.hasAttribute('value'));
    }
  });
}

test('S16: an open sources list shows its authored and relative destinations', async () => {
  const { html } = await renderToString(
    `<ki-sources open>
       <ki-source id="methods" href="/methods" title="Study design"></ki-source>
       <ki-source id="report"><a href="https://example.org/study">Report</a></ki-source>
     </ki-sources>`,
    options,
  );
  const host = createFragment(html).querySelector('ki-sources');
  const list = host.querySelector('template').content.querySelector('details[open]:not([hidden])');
  assert.ok(list);
  assert.equal(list.querySelectorAll('li').length, 2);
  assert.ok(list.querySelector('a[href="/methods"]'));
  assert.ok(list.querySelector('slot[name="source-report"]'));
});

test('S16: a segmented control exposes the authored selection in the initial response', async () => {
  const { html } = await renderToString(
    `<ki-segmented-control label="Time range" value="week">
       <ki-segment value="day">Day</ki-segment><ki-segment value="week">Week</ki-segment>
     </ki-segmented-control>`,
    options,
  );
  const buttons = Array.from(createFragment(html).querySelectorAll('ki-segment'), (segment) =>
    segment.querySelector('template').content.querySelector('[role="radio"]'),
  );
  assert.deepEqual(
    buttons.map((button) => button.getAttribute('aria-checked')),
    ['false', 'true'],
  );
  assert.ok(buttons.every((button) => !button.hasAttribute('disabled')));
});

test('S14: an authored writing suggestion renders beside its textarea without a browser registry', async () => {
  const { html } = await renderToString(
    '<ki-textarea id="draft" value="Original"></ki-textarea><ki-writing-assistant for="draft" suggestion="Revised text"></ki-writing-assistant>',
    { fullDocument: false, removeUnusedStyles: false },
  );
  assert.match(html, /Revised text/u);
});
