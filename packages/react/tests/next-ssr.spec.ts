// @spec:309-web-ssr-progressive-enhancement
import { KiAlert, KiForm, KiTestResults } from '../src/next.js';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

it('S18: renders an authored slot and nested DSD without rewriting text or classes', async () => {
  const page = await KiAlert({
    id: 'notice',
    className: 'example',
    tone: 'danger',
    heading: 'Notice',
    children: [
      'Two  spaces.',
      createElement('a', { slot: 'actions', href: '#details' }, 'Details'),
    ],
  });
  const html = renderToStaticMarkup(page);
  expect(html).toMatch(/<ki-alert[^>]*class="example [^"]*"/u);
  expect(html).toContain('<template shadowrootmode="open">');
  expect(html).toMatch(/<ki-icon\b[^>]*\bs-id="/u);
  expect(html).toContain('Two  spaces.');
  expect(html).toContain('<a slot="actions" href="#details">');
  expect(page.props).toMatchObject({
    clientHtml: 'Two  spaces.<a slot="actions" href="#details">Details</a>',
  });
});

it('S18: authored slots cannot supply another declarative shadow root', async () => {
  await expect(
    KiAlert({
      children: createElement('div', null, createElement('template', { shadowrootmode: 'open' })),
    }),
  ).rejects.toThrow('Server-rendered slots cannot declare shadow roots');
});

it('S14: an invalid server slot rejects the render instead of returning partial HTML', async () => {
  function DynamicSlot() {
    return null;
  }
  await expect(KiAlert({ children: createElement(DynamicSlot) })).rejects.toThrow(
    'Server-rendered slots accept text, fragments and intrinsic elements',
  );
});

it('S18: structured props reach the same Stencil render as attributes', async () => {
  const page = await KiTestResults({
    suites: [{ name: 'Validation', tests: [{ name: 'Submission', status: 'passed' }] }],
  });
  const html = renderToStaticMarkup(page);
  expect(html).toContain('Validation');
  expect(html).toContain('Submission');
});

it('S18: the server form accepts authored native fields and attribute-backed options', async () => {
  const page = await KiForm({
    heading: 'Edit record',
    fieldGrid: true,
    children: createElement(
      'label',
      null,
      'Note',
      createElement('input', { name: 'note', defaultValue: 'Saved' }),
    ),
  });
  const html = renderToStaticMarkup(page);
  expect(html).toContain('Edit record');
  expect(html).toContain('<input name="note" value="Saved">');
});

it('S18: global attributes retain their native client mount values', async () => {
  const page = await KiAlert({
    hidden: true,
    inert: true,
    lang: 'en',
    dir: 'rtl',
    title: 'Details',
    tabIndex: -1,
    ...{ 'data-reference': 'notes', 'aria-label': 'Note' },
  });
  const expected = {
    hidden: true,
    inert: true,
    lang: 'en',
    dir: 'rtl',
    title: 'Details',
    tabindex: '-1',
    'data-reference': 'notes',
    'aria-label': 'Note',
  };
  expect(page.props).toMatchObject({ attributes: expected });
  const untilFound = await KiAlert({ hidden: 'until-found' } as unknown as Parameters<
    typeof KiAlert
  >[0]);
  expect(untilFound.props).toMatchObject({ attributes: { hidden: 'until-found' } });
  const visible = await KiAlert({ hidden: false, inert: false });
  expect(visible.props).not.toHaveProperty('attributes.hidden');
  expect(visible.props).not.toHaveProperty('attributes.inert');
});

it('S18: static slot URL attributes retain links and discard executable destinations', async () => {
  const page = await KiAlert({
    children: [
      createElement('a', { href: '/details' }, 'Details'),
      createElement('a', { href: ' \tJaVa\nscript:void 0' }, 'Unavailable'),
      createElement('button', { formAction: 'javascript:void 0' }, 'Save'),
      createElement('iframe', { title: 'Preview', src: 'data:text/html,Preview' }),
      createElement('svg', null, createElement('use', { xlinkHref: 'javascript:void 0' })),
    ],
  });
  const html = renderToStaticMarkup(page);
  expect(html).toContain('<a href="/details">Details</a>');
  expect(html).toContain('<a>Unavailable</a>');
  expect(html).not.toMatch(/(?:href|forma[cC]tion)="[^"]*script:|data:text\/html/u);
});
