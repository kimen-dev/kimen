import { expect, it } from 'vitest';
import {
  transcriptCueAction,
  transcriptMatches,
  transcriptCopyText,
} from './ki-transcript.playback';

const cues = [
  { start: 0, end: 4, speaker: 'Ana', text: 'Start here.' },
  { start: 4, end: 8, speaker: 'Leo', text: 'Continue.' },
];

it('preserves the seek time while replacing the first timestamp placeholder', () => {
  expect(
    transcriptCueAction(
      { start: 4.25, end: 8, speaker: 'Leo', text: 'Continue.' },
      'Play from {time} ({time})',
    ),
  ).toEqual({
    label: 'Play from 0:04 ({time})',
    time: '0:04',
    seek: { time: 4.25 },
  });
});

it('preserves cue identity and formats the complete copy independently of matching', () => {
  expect(transcriptMatches(cues, ' lEO ')[0]).toBe(cues[1]);
  expect(transcriptCopyText(cues)).toBe('0:00 Ana Start here.\n0:04 Leo Continue.');
});
