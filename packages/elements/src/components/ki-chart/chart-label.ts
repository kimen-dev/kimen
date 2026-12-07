export function wrapLabel(label: string, limit: number, segmenter?: Intl.Segmenter): string[] {
  const text = label.trim();
  const characters = segmenter
    ? Array.from(segmenter.segment(text), ({ segment }) => segment)
    : Array.from(text);
  const lines: string[] = [];
  let start = 0;
  while (start < characters.length) {
    const end = Math.min(start + limit, characters.length);
    let space = end;
    while (space > start && !/^\s/u.test(characters[space] ?? '')) space--;
    const stop = end < characters.length && space > start ? space : end;
    lines.push(characters.slice(start, stop).join('').trimEnd());
    start = stop;
    while (/^\s/u.test(characters[start] ?? '')) start++;
  }
  return lines;
}
