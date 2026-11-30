import { describe, expect, it } from 'vitest';
import { diffLines, parsePatch, splitRows } from './line-diff';

describe('line diff', () => {
  it('aligns a replacement and preserves subsequent line numbers', () => {
    const lines = diffLines('a\nb\nd\n', 'a\nc\nd\n');
    expect(lines).toEqual([
      { text: 'a', before: 1, after: 1 },
      { text: 'b', before: 2 },
      { text: 'c', after: 2 },
      { text: 'd', before: 3, after: 3 },
    ]);
    expect(splitRows(lines)[1]).toEqual([lines[1], lines[2]]);
  });

  it('distinguishes a missing final newline and keeps an empty file empty', () => {
    expect(diffLines('a', 'a\n')).toEqual([
      { text: 'a', before: 1 },
      { text: 'a', after: 1 },
    ]);
    expect(diffLines('', 'a')).toEqual([{ text: 'a', after: 1 }]);
  });

  it('preserves CRLF content and leaves an inserted blank line visible', () => {
    expect(diffLines('a\r\nb\r\n', 'a\nb\n\n')).toEqual([
      { text: 'a', before: 1, after: 1 },
      { text: 'b', before: 2, after: 2 },
      { text: '', after: 3 },
    ]);
  });

  it('reads patch offsets and distinguishes header-looking lines from metadata', () => {
    expect(parsePatch('--- a/a\n+++ b/a\n@@ -12,2 +18,2 @@ fn\n x\n---a\n+++b\n')).toEqual([
      { text: 'x', before: 12, after: 18 },
      { text: '--a', before: 13 },
      { text: '++b', after: 19 },
    ]);
    expect(parsePatch('@@ -1,2 +1,2 @@\n a\n')).toBeUndefined();
    expect(parsePatch('@@ -0,0 +1 @@\n+only\n\\ No newline at end of file')).toEqual([
      { text: 'only', after: 1 },
    ]);
  });

  it('retains the unchanged interior of a large comparison with changed endpoints', () => {
    const interior = Array.from({ length: 1000 }, (_, index) => `same ${String(index)}`).join('\n');
    const lines = diffLines(`before\n${interior}\nold`, `after\n${interior}\nnew`);
    expect(lines.filter((line) => line.before === undefined)).toHaveLength(2);
    expect(lines.filter((line) => line.after === undefined)).toHaveLength(2);
    expect(lines[501]).toEqual({ text: 'same 499', before: 501, after: 501 });
  });

  it('reports an unresolved range when the work budget is exhausted', () => {
    const before = ['start', ...Array<string>(1100).fill('old'), 'end'].join('\n');
    const after = ['start', ...Array<string>(1100).fill('new'), 'end'].join('\n');
    expect(diffLines(before, after)).toEqual([
      { text: 'start', before: 1, after: 1 },
      { text: '', unresolved: { before: [2, 1101], after: [2, 1101] } },
      { text: 'end', before: 1102, after: 1102 },
    ]);
  });

  it.each([
    '@@ -1,2 +1,2 @@\n a\n b\n@@ -2 +3 @@\n-c\n+d',
    '@@ -1,2 +1,2 @@\n a\n b\n@@ -3 +2 @@\n-c\n+d',
    '@@ -1,2 +1,2 @@\n a\n b\n@@ -1,0 +3 @@\n+c',
    '@@ -0 +1 @@\n-a\n+b',
    '@@ -1 +0 @@\n-a\n+b',
  ])('rejects overlapping or invalid ranges in %s', (patch) => {
    expect(parsePatch(patch)).toBeUndefined();
  });

  it('allows adjacent ranges and anchors at the edge of a previous hunk', () => {
    expect(parsePatch('@@ -1 +1 @@\n-a\n+b\n@@ -1,0 +2 @@\n+c\n@@ -2 +3 @@\n-d\n+e')).toEqual([
      { text: 'a', before: 1 },
      { text: 'b', after: 1 },
      { text: 'c', after: 2 },
      { text: 'd', before: 2 },
      { text: 'e', after: 3 },
    ]);
  });
});
