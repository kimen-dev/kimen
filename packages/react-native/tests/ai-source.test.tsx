import { expect, it, jest } from '@jest/globals';
import { sourceFields } from '../src/ai-source.js';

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

function withNativeURL() {
  const { URL: nativeURL } = jest.requireActual<{ URL: typeof URL }>(
    'react-native/Libraries/Blob/URL',
  );
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'URL');
  if (!previous) throw new Error('Expected the Jest React Native URL runtime');
  Object.defineProperty(globalThis, 'URL', { configurable: true, value: nativeURL });
  return () => {
    Object.defineProperty(globalThis, 'URL', previous);
  };
}

it.each([
  ['https://example.org/articles/@contributor', 'example.org'],
  ['https://[::1]:8443/@contributor', '[::1]'],
])('reads the authority of %s under the real React Native URL runtime', (href, domain) => {
  const runtime = withNativeURL();
  try {
    expect(sourceFields({ sourceTitle: 'Article', href })).toMatchObject({
      destination: href,
      domain,
    });
  } finally {
    runtime();
  }
});

it.each(['https://example.org:abc/article', 'https://example.org:65536/article'])(
  'rejects invalid HTTP authority %s under the real React Native URL runtime',
  (href) => {
    const runtime = withNativeURL();
    try {
      expect(sourceFields({ sourceTitle: 'Article', href })).toBeUndefined();
    } finally {
      runtime();
    }
  },
);
