// @native:ki-source
// @spec:110-ki-sources
import { expect, it } from '@jest/globals';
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
