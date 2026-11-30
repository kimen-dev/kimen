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

  it('bounds the high-edit computation while preserving unchanged file edges', () => {
    const before = ['start', ...Array<string>(1100).fill('old'), 'end'].join('\n');
    const after = ['start', ...Array<string>(1100).fill('new'), 'end'].join('\n');
    const lines = diffLines(before, after);
    expect(lines).toHaveLength(2202);
    expect(lines.at(-1)).toEqual({ text: 'end', before: 1102, after: 1102 });
  });
});
