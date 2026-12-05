import { expect, it } from 'vitest';
import { readSourceUrl } from '../src/components/ki-sources/sources-url.js';
import { parseHttpSource } from '../src/components/ki-sources/sources-hostname.js';
import { idnaBase, idnaUrls } from './fixtures/idna-hosts.js';

it.each(idnaUrls)('110 S2 S4 canonicalizes the host of %s', (input, expected) => {
  const absolute = input.startsWith('//') ? `https:${input}` : input;
  const webHost = readSourceUrl(input, idnaBase)?.domain ?? null;
  // The URL Standard now allows ASCII hosts to bypass A-label validity checks.
  // Some browser versions still perform those checks.
  const ascii = /^https:\/\/(xn--[a-z0-9.-]+)\/$/u.exec(input)?.[1];
  if (expected === null && ascii) {
    expect([null, ascii]).toContain(webHost);
  } else {
    expect(webHost).toBe(expected);
  }
  expect(parseHttpSource(absolute)?.domain ?? null).toBe(expected);
});
