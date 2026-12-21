import { formatPlaybackTime } from '../ki-audio/ki-audio.media';
import type { KiTranscriptSegment } from './ki-transcript.model';

export function transcriptCueAction(
  cue: KiTranscriptSegment,
  template: string,
): {
  time: string;
  label: string;
  seek: { time: number };
} {
  const time = formatPlaybackTime(cue.start);
  return { time, label: template.replace('{time}', time), seek: { time: cue.start } };
}

export function transcriptMatches(
  cues: readonly KiTranscriptSegment[],
  input: string,
): readonly KiTranscriptSegment[] {
  const query = input.trim().toLocaleLowerCase();
  return cues.filter(
    ({ text, speaker }) =>
      !query ||
      text.toLocaleLowerCase().includes(query) ||
      speaker?.toLocaleLowerCase().includes(query),
  );
}

export function transcriptCopyText(cues: readonly KiTranscriptSegment[]): string {
  return cues
    .map(({ start, speaker, text }) =>
      [formatPlaybackTime(start), speaker, text].filter(Boolean).join(' '),
    )
    .join('\n');
}

export function transcriptSpeakerInitials(speaker: string | undefined): string | undefined {
  return speaker
    ?.trim()
    .split(/\s+/u)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('');
}
