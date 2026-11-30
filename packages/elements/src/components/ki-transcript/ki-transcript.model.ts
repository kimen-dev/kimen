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

export function parseWebVtt(source: string): KiTranscriptSegment[] {
  const [header, ...blocks] = source
    .trimStart()
    .replace(/\r\n?/gu, '\n')
    .split(/\n(?:[\t ]*\n)+/u);
  if (!/^WEBVTT(?:[\t \n]|$)/u.test(header ?? '')) return [];

  const cues = blocks.flatMap((block): KiTranscriptSegment[] => {
    const lines = block.split('\n');
    if (/^(?:NOTE|STYLE|REGION)(?:[\t ]|$)/u.test(lines[0] ?? '')) return [];
    const index = lines[0]?.includes('-->') ? 0 : 1;
    const match = /^(\S+)[\t ]+-->[\t ]+(\S+)/u.exec(lines[index] ?? '');
    if (!match) return [];
    const start = timestamp(match[1] ?? '');
    const end = timestamp(match[2] ?? '');
    const payload = lines
      .slice(index + 1)
      .join('\n')
      .trimEnd();
    const voice = /^<v[\t ]+([^>]+)>/u.exec(payload);
    const speaker = voice?.[1]?.trim();
    const text = voice ? payload.slice(voice[0].length).replace(/<\/v>$/u, '') : payload;
    return [{ start, end, text, ...(speaker ? { speaker } : {}) }];
  });
  return transcriptSegments(cues) ?? [];
}
