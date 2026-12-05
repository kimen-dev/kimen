import { expect, it } from 'vitest';
import { isAbsoluteUrl } from './absolute-url.js';

it.each([
  'example.test/path',
  '//example.test/path',
  'https://',
  'https://example.test:99999',
  'https://[bad:ip]',
  'https://%00.example',
  'https://999.100.10.1',
  'https://example.test/path',
  'https://user@name:p@bücher.example/a',
  'https:/example.test',
  'http://[::1]:8080',
  'ftp://example.test',
  'wss://example.test',
  'file:///path',
  'file://C:/path',
  'file://host:80/path',
  'mailto:team@example.test',
  'data:text/plain,hello',
  'custom:///path',
  'custom://%zz/path',
  'custom://bad host/path',
  'custom://:80/path',
  ' \thttps://example.test\n ',
])('matches the WHATWG parser without a base for %j', (value) => {
  expect(isAbsoluteUrl(value)).toBe(URL.canParse(value));
});
