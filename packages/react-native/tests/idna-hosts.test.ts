// @native:ki-source
// @spec:110-ki-sources
import { expect, it, jest } from '@jest/globals';
import { idnaUrls } from '../../elements/browser-tests/fixtures/idna-hosts.js';
import { cleanUrlInput, parseHttpSource, readHttpSource } from '#kimen-shared/sources-hostname';

it.each(idnaUrls)(
  'S2 S4 matches WHATWG HTTP(S) host and destination for %s',
  (input, host, href, origin) => {
    const source = parseHttpSource(cleanUrlInput(input));
    expect(source?.domain ?? null).toBe(host);
    expect(source?.destination ?? null).toBe(href);
    expect(readHttpSource(cleanUrlInput(input))?.origin ?? null).toBe(origin);
  },
);

it('S2 uses pinned normalization for Unicode 17 and compatibility mappings', () => {
  const normalize = jest.spyOn(String.prototype, 'normalize').mockImplementation(() => {
    throw new Error('IDNA must use pinned Unicode 17 NFC');
  });
  try {
    for (const [host, expected] of [
      ['\u{16D63}\u{16D67}.example', 'xn--cj0f.example'],
      ['\u{16D69}.example', 'xn--cj0f.example'],
      ['℡.example', 'tel.example'],
    ] as const) {
      expect(parseHttpSource(`https://${host}/`)).toEqual({
        domain: expected,
        destination: `https://${expected}/`,
      });
      expect(readHttpSource(`https://${host}/`)?.origin).toBe(`https://${expected}`);
    }
    expect(normalize).not.toHaveBeenCalled();
  } finally {
    normalize.mockRestore();
  }
});
