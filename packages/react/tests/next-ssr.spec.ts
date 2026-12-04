// @spec:309-web-ssr-progressive-enhancement
import { KiAlert, KiTestResults } from '@kimen/react/next';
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
