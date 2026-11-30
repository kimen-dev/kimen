import { expect, it } from 'vitest';
import { expandMentionRange, findMention, updateMentionRanges } from './ki-prompt-input.mentions';

const token = { id: 'a', kind: 'file', label: 'spec.md', start: 5, end: 13 };

it('finds a trigger at a word boundary and skips already inserted tokens', () => {
  expect(findMention('Read @spec.md', 13, ['@', '/'], [token])).toBeUndefined();
  expect(findMention('Read @sp', 8, ['@', '/'], [])).toEqual({
    trigger: '@',
    query: 'sp',
    start: 5,
    end: 8,
  });
  expect(findMention('a@sp', 4, ['@'], [])).toBeUndefined();
});

it('expands selections to consume full mentions but leaves adjacent text alone', () => {
  expect(expandMentionRange([token], 8, 11)).toEqual([5, 13]);
  expect(expandMentionRange([token], 13, 14)).toEqual([13, 14]);
});

it('translates intact mentions and drops edited mentions', () => {
  expect(updateMentionRanges([token], 0, 0, 2)).toEqual([{ ...token, start: 7, end: 15 }]);
  expect(updateMentionRanges([token], 6, 8, 0)).toEqual([]);
  expect(updateMentionRanges([token], 13, 13, 1)).toEqual([token]);
});
