// @native:ki-source
// @spec:110-ki-sources
import { URL as NodeURL } from 'node:url';
import { expect, it } from '@jest/globals';
import { idnaBase, idnaUrls } from '../../elements/browser-tests/fixtures/idna-hosts.js';
import { parseHttpSource } from '../../elements/src/components/ki-sources/sources-hostname.js';

it.each(idnaUrls)('S2 S4 canonicalizes the host of %s', (input, expected, ada) => {
  const absolute = input.startsWith('//') ? `https:${input}` : input;
  const webHost = NodeURL.parse(input, idnaBase)?.hostname ?? null;
  const nativeHost = parseHttpSource(absolute)?.domain ?? null;
  expect(nativeHost).toBe(expected);
  // Ada 3.4.4 diverges on bidi and ContextJ.
  // Keep the browser/UTS #46 outcome and the observed Node exceptions explicit.
  expect(webHost).toBe(ada ?? expected);
});
