import { describe, expect, it } from 'vitest';
import { formatSourceLabel, orderSources } from './sources-model';
import { sameSource } from './sources-scope';
import { readSourceUrl } from './sources-url';

describe('source order', () => {
  it('uses the first resolved citation, then preserves declaration order for uncited sources', () => {
    const sources = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    expect(orderSources(sources, ['b', 'missing', 'b', 'a'])).toEqual([
      { id: 'b' },
      { id: 'a' },
      { id: 'c' },
      { id: 'd' },
    ]);
  });
});

describe('source URLs', () => {
  it.each([
    ['../methods', 'docs.example.org'],
    ['#details', 'docs.example.org'],
    ['HTTPS://Sources.Example.org:443/research/../methods', 'sources.example.org'],
  ])('keeps %j as authored and derives the destination hostname', (href, domain) => {
    expect(readSourceUrl(href, 'https://docs.example.org:8443/research/findings/')).toEqual({
      href,
      domain,
    });
  });

  it.each(['', '  ', 'https://', 'javascript:;', 'java\tscript:;', 'data:text/plain,example'])(
    'rejects unavailable destinations such as %j',
    (href) => {
      expect(readSourceUrl(href, 'https://example.org')).toBeUndefined();
    },
  );

  it('rejects a relative URL when its base has no allowed scheme', () => {
    expect(readSourceUrl('/example', 'file:///research.html')).toBeUndefined();
  });
});

it('treats a new hostname as a source change when the authored href stays the same', () => {
  const source = {
    id: 'methods',
    number: 1,
    title: 'Methods',
    snippet: '',
    href: '../methods',
    domain: 'docs.example.org',
  };
  expect(sameSource(source, { ...source, domain: 'research.example.org' })).toBe(false);
});

it('interpolates templates once and keeps absent placeholders and title text literal', () => {
  expect(
    formatSourceLabel('{title} [{number}] {other}', { title: 'A {number} $&', number: '1' }),
  ).toBe('A {number} $& [1] {other}');
});
