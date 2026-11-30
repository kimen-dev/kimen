import { expect, it } from 'vitest';
import {
  changedRange,
  expandMentionRange,
  findMention,
  updateMentionRanges,
} from './ki-prompt-input.mentions';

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

it.each(['Look at @an', '@an'])('drops the selected token when pasting plain text %s', (paste) => {
  const ana = { id: 'ana', kind: 'person', label: 'an', start: 0, end: 3 };
  const { start, end, insertedLength } = changedRange('@an', paste, 0, 3);
  expect(updateMentionRanges([ana], start, end, insertedLength)).toEqual([]);
});

it('preserves adjacent punctuation and reads the rest of a file name', () => {
  expect(findMention('@an, thanks', 3, ['@'], [])).toEqual({
    trigger: '@',
    query: 'an',
    start: 0,
    end: 3,
  });
  expect(findMention('Read (@q3-runs.csv).', 11, ['@'], [])).toMatchObject({
    start: 6,
    end: 18,
  });
});

it('looks only at the word by the caret in a long draft and skips disabled triggers', () => {
  const draft = 'x'.repeat(60_000) + ' @n';
  const start = performance.now();
  expect(findMention(draft, draft.length, [], [])).toBeUndefined();
  expect(findMention(draft, draft.length, ['@'], [])?.query).toBe('n');
  expect(performance.now() - start).toBeLessThan(400);
});
