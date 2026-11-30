const tones = ['muted', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'default'] as const;
type AnsiTone = (typeof tones)[number];
interface AnsiRun {
  text: string;
  tone: AnsiTone | undefined;
}

// Consume OSC (including terminal hyperlinks), control strings and CSI.
// Each expression is local to the conversion so streaming calls can overlap.
export function ansiLines(lines: readonly string[]): AnsiRun[][] {
  const escape =
    // eslint-disable-next-line no-control-regex -- ANSI escape and control bytes are the input grammar.
    /\x1b(?:\][^\x07\x1b]*(?:\x07|\x1b\\|$)|[PX^_][^\x1b]*(?:\x1b\\|$)|\[([0-?]*)([ -/]*)([@-~])|[@-_])|[\x00-\x08\x0b-\x1f\x7f]/gu;
  let tone: AnsiTone | undefined;
  return lines.map((line) => {
    const runs: AnsiRun[] = [];
    let start = 0;
    const append = (end: number): void => {
      if (end <= start) return;
      const text = line.slice(start, end);
      const previous = runs.at(-1);
      if (previous && previous.tone === tone) previous.text += text;
      else runs.push({ text, tone });
    };
    for (const match of line.matchAll(escape)) {
      append(match.index);
      start = match.index + match[0].length;
      if (match[3] !== 'm' || match[2] !== '') continue;
      const codes = (match[1] ?? '').split(';');
      for (let index = 0; index < codes.length; index += 1) {
        const code = Number(codes[index]);
        if (code === 0 || code === 39) tone = undefined;
        else if (code >= 30 && code <= 37) tone = tones[code - 30];
        else if (code >= 90 && code <= 97) tone = tones[code - 90];
        else if ([38, 48, 58].includes(code)) {
          const mode = codes[index + 1];
          index += mode === '2' ? 4 : mode === '5' ? 2 : 0;
        }
      }
    }
    append(line.length);
    return runs;
  });
}
