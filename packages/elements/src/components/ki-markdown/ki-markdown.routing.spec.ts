import { expect, it } from 'vitest';
import { markdownCodeContent, markdownSource } from './ki-markdown.routing';

it('reads an explicitly empty source instead of the slot', () => {
  expect(markdownSource('', 'fallback')).toBe('');
  expect(markdownSource(undefined, 'fallback')).toBe('fallback');
});

it('decodes the code language while keeping fenced code literal', () => {
  expect(markdownCodeContent({ type: 'code', lang: 'c&#43;&#43;', text: '&lt;' })).toEqual({
    language: 'c++',
    text: '&lt;',
  });
});
