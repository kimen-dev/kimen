export interface SelectAccessibilityTree {
  blink: string[];
  platform: string[];
  focused: boolean;
}

export interface SelectAccessibilityInspection {
  format: 'linux' | 'mac';
  trees: Record<
    'open' | 'inheritedOption' | 'committed' | 'inheritedValue',
    SelectAccessibilityTree
  >;
}

/** Read the platform text runs that intersect the named phrase in a Linux dump. */
export function atkTextLanguages(tree: readonly string[], phrase: string): (string | null)[] {
  const languages = new Set<string | null>();
  for (const line of tree) {
    const match = /(?:^| )text='(.*?)'(?: hypertext='.*')?$/u.exec(line);
    if (!match) continue;
    const text = match[1] ?? '';
    const index = text.indexOf(phrase);
    if (index < 0) continue;
    // ATK offsets count Unicode code points.
    const start = Array.from(text.slice(0, index)).length;
    const end = start + Array.from(phrase).length;
    const runs = [
      ...line.slice(0, match.index).matchAll(/(?:^| )offset=(\d+)(.*?)(?= offset=\d+|$)/gu),
    ];
    if (runs.length === 0 || Number(runs[0]?.[1]) > start) languages.add(null);
    for (const [runIndex, run] of runs.entries()) {
      const next = Number(runs[runIndex + 1]?.[1] ?? Infinity);
      if (Number(run[1]) < end && next > start) {
        languages.add(/(?:^| )language=([^\s]+)/u.exec(run[2] ?? '')?.[1] ?? null);
      }
    }
  }
  return [...languages];
}
