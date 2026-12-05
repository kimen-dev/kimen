// @spec:309-web-ssr-progressive-enhancement
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

import { KiAlert, KiCitation, KiInput, KiMenu, KiPopover } from '../src/next.js';

it('S18: the citation reference and source link survive server host serialization', async () => {
  const citation = await KiCitation({
    citationRef: 'evidence',
    ssrContext: { source: { id: 'evidence', title: 'Evidence', href: '/evidence' } },
  });
  const markup = renderToStaticMarkup(citation);
  expect(markup).toContain('data-ki-citation-ref="evidence"');
  expect(markup).toContain('href="/evidence"');
  expect(markup).toContain('Source 1: Evidence');
});

it('S18: a disabled fieldset suppresses validation outside its first legend', async () => {
  const props = { label: 'Topic', value: 'Original', customError: 'Correct the topic' };
  const disabled = renderToStaticMarkup(
    await KiInput({ ...props, ssrContext: { fieldset: 'disabled' } }),
  );
  expect(disabled).toMatch(/<input\b[^>]*\bdisabled(?:=|[\s>])/u);
  expect(disabled).toContain('aria-invalid="false"');
  expect(disabled).not.toContain('>Correct the topic<');
  expect(disabled).not.toContain('<fieldset');

  const legend = renderToStaticMarkup(
    await KiInput({ ...props, ssrContext: { fieldset: 'first-legend' } }),
  );
  expect(legend).not.toMatch(/<input\b[^>]*\bdisabled(?:=|[\s>])/u);
  expect(legend).toContain('aria-invalid="true"');
  expect(legend).toContain('>Correct the topic<');
});

it('S18: sibling anchors keep initially open panels visible in isolated renders', async () => {
  const menu = renderToStaticMarkup(
    await KiMenu({
      open: true,
      anchor: 'options',
      ssrContext: { anchorId: 'options' },
      children: h('ki-menu-item', { value: 'edit' }, 'Edit entry'),
    }),
  );
  const popover = renderToStaticMarkup(
    await KiPopover({
      open: true,
      for: 'more',
      ssrContext: { anchorId: 'more' },
      children: h('a', { href: '/details' }, 'Read entry'),
    }),
  );
  for (const [html, part, visible] of [
    [menu, 'popup', 'Edit entry'],
    [popover, 'surface', 'Read entry'],
  ] as const) {
    expect(html).toContain(`part="${part}"`);
    expect(html).toContain(visible);
    expect(html).not.toContain('popover="manual"');
    expect(html).not.toMatch(/<button[^>]+id="(?:options|more)"/u);
  }
});

it('S18: form context keeps authored native form fields and their defaults', async () => {
  const html = renderToStaticMarkup(
    await KiAlert({
      heading: 'Form',
      ssrContext: { form: { id: 'preferences' } },
      children: h('input', { form: 'preferences', name: 'topic', defaultValue: 'Original' }),
    }),
  );
  expect(html).toContain('<input form="preferences" name="topic" value="Original">');
  expect(html).not.toContain('<form');
  expect(html).not.toContain('ssrContext');
});
