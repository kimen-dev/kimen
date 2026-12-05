import { expect, it } from 'vitest';
import { readSourceUrl } from '../src/components/ki-sources/sources-url.js';
import { idnaBase, idnaUrls, networkPathSource } from './fixtures/idna-hosts.js';

it.each(idnaUrls)('110 S2 S4 matches the WHATWG hostname for %s', (input, host) => {
  expect(readSourceUrl(input, idnaBase)?.domain ?? null).toBe(host);
});

it('110 S2 S4 resolves a network-path source against the document base', () => {
  expect(readSourceUrl(networkPathSource, idnaBase)).toEqual({
    href: networkPathSource,
    domain: 'protocol.relative.invalid',
  });
});
