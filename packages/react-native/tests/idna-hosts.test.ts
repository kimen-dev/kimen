// @native:ki-source
// @spec:110-ki-sources
import { URL as NodeURL } from 'node:url';
import { expect, it, jest } from '@jest/globals';
import { additionalIdnaUrls, idnaUrls } from '../../elements/browser-tests/fixtures/idna-hosts.js';
import { cleanUrlInput, parseHttpSource, readHttpSource } from '#kimen-shared/sources-hostname';

function nodeResult(input: string) {
  try {
    const url = new NodeURL(input);
    return [url.hostname, url.href, url.origin];
  } catch {
    return [null, null, null];
  }
}

function nativeResult(input: string) {
  const cleaned = cleanUrlInput(input);
  const source = parseHttpSource(cleaned);
  return [
    source?.domain ?? null,
    source?.destination ?? null,
    readHttpSource(cleaned)?.origin ?? null,
  ];
}

// WPT takes precedence for the named ASCII A-label cases in the pinned
// toascii.json and urltestdata.json fixtures (see fixtures/wpt/README.md).
const wptAsciiOverrides = new Set([
  'https://xn--a/x',
  'https://xn--a.xn--zca/x',
  'https://xn--ls8h=/x',
  'https://xn--1ug.example/x',
  'https://xn--a-yoc/x',
  'https://xn--zn7c.com/x',
  'https://xn--0.com/x',
  'http://a.b.c.xn--pokxncvks',
  'http://10.0.0.xn--pokxncvks',
  'http://a.b.c.XN--pokxncvks',
  'http://a.b.c.Xn--pokxncvks',
  'http://10.0.0.XN--pokxncvks',
  'http://10.0.0.xN--pokxncvks',
  'https://xn--/',
]);

it.each(idnaUrls)(
  'S2 S4 matches Node and the pinned WPT host, destination, and origin for %s',
  (input, host, href, origin) => {
    const node = nodeResult(input);
    const wpt = [host, href, origin];
    if (node[0] === null && wptAsciiOverrides.has(input)) {
      expect(nativeResult(input)).toEqual(wpt);
    } else {
      expect(node).toEqual(wpt);
      expect(nativeResult(input)).toEqual(node);
    }
  },
);

it.each(additionalIdnaUrls)('S2 S4 matches Node for %s', (input) => {
  expect(nativeResult(input)).toEqual(nodeResult(input));
});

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
