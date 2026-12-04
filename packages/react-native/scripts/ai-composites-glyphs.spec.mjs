import { expect, it } from 'vitest';
import { bundleNativeEntry } from './size.mjs';

it.each([
  ['./ki-ai-label', ['sparkles']],
  ['./ki-file-card', ['download', 'file', 'file-text', 'image', 'music', 'table', 'video', 'x']],
  ['./ki-markdown', ['check', 'copy']],
  ['./ki-transcript', ['search', 'copy']],
])('retains the required glyph registrations in the production %s consumer', (entry, glyphs) => {
  const { text } = bundleNativeEntry(entry).outputFiles[0];
  const registered = Array.from(text.matchAll(/"([\w-]+)",["']</gu), ([, name]) => name);
  expect(registered).toEqual(expect.arrayContaining(glyphs));
});

it('bundles plain Markdown samples without the standalone link, advanced code paint or spinner', () => {
  const { text } = bundleNativeEntry('./ki-markdown').outputFiles[0];
  const unused = ['external-link', 'ki-code-line-number', 'ki-code-highlight-bg', 'ki-spinner'];
  expect(unused.filter((feature) => text.includes(feature))).toEqual([]);
});
