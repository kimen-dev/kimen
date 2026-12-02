// @native:ki-source
// @spec:110-ki-sources
import { URL as NodeURL } from 'node:url';
import { expect, it, jest } from '@jest/globals';
import { sourceFields } from '../src/ai-source.js';

// Load the web-only oracle in Jest without adding it to the native bundle.
const { readSourceUrl } = jest.requireActual<{
  readSourceUrl: (href: string, base: string) => { domain: string } | undefined;
}>('../../elements/src/components/ki-sources/sources-url');

it('keeps relative references for the host router and excludes unsupported destinations', () => {
  for (const href of ['/study', '../study', '#sample', '?preview=1']) {
    expect(sourceFields({ sourceTitle: 'Study', href })?.destination).toBe(href);
  }
  for (const href of ['javascript:ignored', '//example.org/study', 'https://', 'foo\\bar']) {
    expect(sourceFields({ sourceTitle: 'Study', href })).toBeUndefined();
  }
  expect(sourceFields({ sourceTitle: 'Study', snippet: 'Local note' })).toEqual({
    title: 'Study',
    snippet: 'Local note',
  });
});

function withURL(implementation: typeof URL | typeof NodeURL) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'URL');
  if (!previous) throw new Error('Expected the Jest URL runtime');
  Object.defineProperty(globalThis, 'URL', { configurable: true, value: implementation });
  return () => {
    Object.defineProperty(globalThis, 'URL', previous);
  };
}

const authorityCases = [
  ['https://example.org/articles/@contributor', 'example.org'],
  ['https://[::1]:8443/@contributor', '[::1]'],
  ['https://[0:0:0:0:0:0:0:1]/article', '[::1]'],
  ['https://[2001:0DB8:0:0:1:0:0:1]/article', '[2001:db8::1:0:0:1]'],
  ['https://[2001:0:0:1:0:0:0:1]/article', '[2001:0:0:1::1]'],
  ['https://[::ffff:192.0.2.1]/article', '[::ffff:c000:201]'],
  ['https://[::192.0.2.1:]/article', undefined],
  ['https://127.1/article', '127.0.0.1'],
  ['https://0x7f.01/article', '127.0.0.1'],
  ['https://0x.1/article', '0.0.0.1'],
  ['https://2130706433/article', '127.0.0.1'],
  ['https://1.2.65535/article', '1.2.255.255'],
  ['https://256.1.1.1/article', undefined],
  ['https://09/article', undefined],
  ['https://1.2.65536/article', undefined],
  ['https://1.2.3.4.5/article', undefined],
  ['https://example.1/article', undefined],
  ['https://bücher.example/article', 'xn--bcher-kva.example'],
  ['https://BU%CC%88CHER.Example./article', 'xn--bcher-kva.example.'],
  ['https://mañana.日本/article', 'xn--maana-pta.xn--wgv71a'],
  ['https://ｂüｃｈｅｒ。example/article', 'xn--bcher-kva.example'],
  ['https://xn--bcher-kva.example/article', 'xn--bcher-kva.example'],
  ['https://xn--a.example/article', undefined],
  ['https://xn--bcher-2pa.example/article', undefined],
  ['https://%CC%81e.example/article', undefined],
  ['https://user name:secret@example.org/article', 'example.org'],
  ['https://user@name:p%ss@example.org:443/article', 'example.org'],
  ['https://bad%20host.example/article', undefined],
  ['https://example.org:abc/article', undefined],
  ['https://example.org:65536/article', undefined],
] as const;

it.each(authorityCases)('S2 S4 matches WHATWG hosts for %s in both runtimes', (href, expected) => {
  const restoreNode = withURL(NodeURL);
  try {
    const domain = readSourceUrl(href, 'https://base.example/')?.domain;
    expect(domain).toBe(expected);
    const readNative = () => sourceFields({ sourceTitle: 'Article', href });
    const nodeFields = readNative();

    const { URL: nativeURL } = jest.requireActual<{ URL: typeof URL }>(
      'react-native/Libraries/Blob/URL',
    );
    const restoreNative = withURL(nativeURL);
    try {
      const expectedFields =
        domain === undefined ? undefined : { title: 'Article', destination: href, domain };
      expect({ node: nodeFields, native: readNative() }).toEqual({
        node: expectedFields,
        native: expectedFields,
      });
    } finally {
      restoreNative();
    }
  } finally {
    restoreNode();
  }
});

it.each([
  'https://snow☃.example/article',
  'https://bü_cher.example/article',
  'https://xn--n3h.example/article',
])('S4 fails closed for non-ASCII labels outside the native allowlist at %s', (href) => {
  expect(sourceFields({ sourceTitle: 'Article', href })).toBeUndefined();
});
