// @spec:100-ki-pagination
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { reactGuideExample } from './doc-react-guide';

const previousHref = '/catalog?lang=es&genre=ciencia%20ficci%C3%B3n&page=1';
const nextHref = '/catalog?lang=es&genre=ciencia%20ficci%C3%B3n&page=3';

function expectCatalogDestination(value: string) {
  const url = new URL(value);
  expect(url.pathname).toBe('/catalog');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    lang: 'es',
    genre: 'ciencia ficción',
    page: '3',
  });
}

it('S5: the React guide generates links with the locale and filter and navigates to them', async () => {
  const html = reactGuideExample('href-template="/catalog?lang=es');
  const result = await commands.followDocPagination(html, 'template');
  expect(result.registered).toBe(true);
  expect(result.language).toBe('es');
  expect(result.next.href).toBe(nextHref);
  expect(result.numberedHref).toBe(nextHref);
  expectCatalogDestination(result.destination);
});

it.each([
  { id: 'S16', mode: 'authored' },
  { id: 'S20', mode: 'script-free' },
] as const)('$id: the React guide follows the authored link in $mode mode', async ({ mode }) => {
  const html = reactGuideExample('<a slot="previous" rel="prev"');
  const result = await commands.followDocPagination(html, mode);
  expect(result.registered).toBe(mode === 'authored');
  expect(result.language).toBe('es');
  expect(result.linkCount).toBe(5);
  expect(result.buttonCount).toBe(0);
  expect(result.previous).toEqual({ rel: 'prev', href: previousHref });
  expect(result.next).toEqual({ rel: 'next', href: nextHref });
  expectCatalogDestination(result.destination);
});
