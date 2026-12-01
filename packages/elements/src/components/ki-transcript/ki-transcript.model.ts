import { asRecord, nonNegativeNumber, readStructuredText } from '../../utils/structured-text';

/** A spoken cue and its time range, in seconds. */
export interface KiTranscriptSegment {
  start: number;
  end: number;
  speaker?: string;
  text: string;
}

export function transcriptSegments(value: unknown): KiTranscriptSegment[] | undefined {
  const values = readStructuredText(value);
  if (!Array.isArray(values)) return undefined;
  return values
    .flatMap((entry: unknown): KiTranscriptSegment[] => {
      const cue = asRecord(entry);
      if (!cue) return [];
      const { start, end, speaker, text } = cue;
      if (
        !nonNegativeNumber(start) ||
        !nonNegativeNumber(end) ||
        end <= start ||
        typeof text !== 'string'
      ) {
        return [];
      }
      return [{ start, end, text, ...(typeof speaker === 'string' ? { speaker } : {}) }];
    })
    .sort((a, b) => a.start - b.start);
}

export function currentCue(
  cues: readonly KiTranscriptSegment[],
  seconds: number,
): KiTranscriptSegment | undefined {
  for (let index = cues.length - 1; index >= 0; index -= 1) {
    const cue = cues[index];
    if (cue && cue.start <= seconds && seconds < cue.end) return cue;
  }
  return undefined;
}

function timestamp(value: string): number {
  const match = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/u.exec(value);
  if (!match) return Number.NaN;
  return (
    Number(match[1] ?? 0) * 3600 +
    Number(match[2]) * 60 +
    Number(match[3]) +
    Number(match[4]) / 1000
  );
}

const isBlank = (line: string | undefined): boolean => /^[\t ]*$/u.test(line ?? '');

function cueTimes(
  line: string | undefined,
): Pick<KiTranscriptSegment, 'start' | 'end'> | undefined {
  const match = /^(\S+)[\t ]+-->[\t ]+(\S+)/u.exec(line ?? '');
  if (!match) return undefined;
  const start = timestamp(match[1] ?? '');
  const end = timestamp(match[2] ?? '');
  return Number.isFinite(start) && Number.isFinite(end) && end > start ? { start, end } : undefined;
}

export function parseWebVtt(source: string): KiTranscriptSegment[] {
  const lines = source.trimStart().split(/\r\n?|\n/u);
  if (!/^WEBVTT(?:[\t ]|$)/u.test(lines[0] ?? '')) return [];

  const cues: KiTranscriptSegment[] = [];
  let index = 1;
  while (!isBlank(lines[index])) index += 1;
  while (index < lines.length) {
    if (isBlank(lines[index])) {
      index += 1;
      continue;
    }
    const direct = cueTimes(lines[index]);
    const times = direct ?? cueTimes(lines[index + 1]);
    if (!times) {
      // Skip metadata and malformed blocks, but recover at a new timing line.
      const metadata = /^(?:NOTE|STYLE|REGION)(?:[\t ]|$)/u.test(lines[index] ?? '');
      index += 1;
      while (!isBlank(lines[index]) && (metadata || !cueTimes(lines[index]))) index += 1;
      continue;
    }
    index += direct ? 1 : 2;
    const start = index;
    while (!isBlank(lines[index]) && !cueTimes(lines[index])) index += 1;
    const payload = lines.slice(start, index).join('\n').trimEnd();
    const voice = /^<v[\t ]+([^>]+)>/u.exec(payload);
    const speaker = voice?.[1]?.trim();
    const text = voice ? payload.slice(voice[0].length).replace(/<\/v>$/u, '') : payload;
    cues.push({ ...times, text, ...(speaker ? { speaker } : {}) });
  }
  return cues.sort((a, b) => a.start - b.start);
}
