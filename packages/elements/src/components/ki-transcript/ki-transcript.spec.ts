import { describe, expect, it } from 'vitest';
import { currentCue, parseWebVtt, transcriptSegments } from './ki-transcript.model';

describe('timed transcript data', () => {
  it('reads cue IDs, settings, multiline text, hour timing and voice annotations', () => {
    expect(
      parseWebVtt(
        '\uFEFFWEBVTT\r\n\r\nNOTE ignore\r\n\r\nslide\r\n01:02:03.005 --> 01:02:05.000 align:start\r\n<v Ana>Ready?\r\nYes.\r\n',
      ),
    ).toEqual([{ start: 3723.005, end: 3725, speaker: 'Ana', text: 'Ready?\nYes.' }]);
  });

  it('ignores malformed timing and preserves hostile-looking text', () => {
    expect(
      parseWebVtt('WEBVTT\n\n00:90.000 --> 01:31.000\nx\n\n00:01.000 --> 00:02.000\n<img src=x>'),
    ).toEqual([{ start: 1, end: 2, text: '<img src=x>' }]);
  });

  it('orders valid cues and prefers the latest active overlapping cue', () => {
    const cues = transcriptSegments([
      { start: 4, end: 5, text: 'B' },
      { start: 0, end: 10, text: 'A' },
      { start: 9, end: 8, text: 'bad' },
    ]);
    expect(cues?.map((cue) => cue.text)).toEqual(['A', 'B']);
    expect(currentCue(cues ?? [], 4)?.text).toBe('B');
    expect(currentCue(cues ?? [], 5)?.text).toBe('A');
    expect(currentCue(cues ?? [], 10)).toBeUndefined();
  });
});

it('reads a cue named STYLE alongside an actual STYLE block', () => {
  expect(
    parseWebVtt(
      'WEBVTT\n\nSTYLE\n::cue { color: lime }\n\nSTYLE\n00:01.000 --> 00:02.000\n<v Ana>First',
    ),
  ).toEqual([{ start: 1, end: 2, speaker: 'Ana', text: 'First' }]);
});

it('recovers at a timing line without a blank separator', () => {
  expect(
    parseWebVtt('WEBVTT\n\n00:01.000 --> 00:02.000\nFirst\n00:02.000 --> 00:03.000\nSecond'),
  ).toEqual([
    { start: 1, end: 2, text: 'First' },
    { start: 2, end: 3, text: 'Second' },
  ]);
});
