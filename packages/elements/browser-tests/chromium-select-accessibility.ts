export interface SelectAccessibilityTree {
  blink: string[];
  platform: string[];
  focused: boolean;
}

export interface SelectAccessibilityInspection {
  format: 'linux' | 'mac';
  trees: Record<
    'open' | 'inheritedOption' | 'committed' | 'inheritedValue' | 'detachedValue',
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

export type SelectPart = 'option' | 'label' | 'value';

function macName(line: string, text: string): boolean {
  return ['AXTitle', 'AXDescription', 'AXLabel'].some((key) => line.includes(`${key}='${text}'`));
}

function macLanguage(line: string): (string | null)[] {
  return [/\bAXLanguage='([^']+)'/u.exec(line)?.[1] ?? null];
}

function descendants(tree: readonly string[], index: number): string[] {
  const parent = tree[index];
  if (parent === undefined) return [];
  const depth = (line: string) => /^\++/u.exec(line)?.[0].length ?? 0;
  const level = depth(parent);
  const end = tree.findIndex((line, position) => position > index && depth(line) <= level);
  return tree.slice(index + 1, end === -1 ? tree.length : end);
}

export function selectPlatformLanguages(
  tree: readonly string[],
  format: 'linux' | 'mac',
  part: SelectPart,
  field: string,
  text: string,
): (string | null)[] {
  if (format === 'linux') {
    const fieldName = ` name='${field}'`;
    const control = tree.find(
      (line) =>
        /^\+*\[combo box\] /u.test(line) &&
        line.includes(fieldName) &&
        /\sfocused(?:\s|$)/u.test(line),
    );
    if (part === 'value') return control ? atkTextLanguages([control], text) : [];
    if (part === 'label') {
      const labels = tree.filter((line) => /^\+*\[label\] /u.test(line));
      return atkTextLanguages(control ? [...labels, control] : labels, text);
    }
    const list = tree.findIndex(
      (line) => /^\+*\[list box\] /u.test(line) && line.includes(fieldName),
    );
    const option = descendants(tree, list).find(
      (line) => /^\+*\[(?:list|menu) item\] /u.test(line) && line.includes(` name='${text}'`),
    );
    return option ? atkTextLanguages([option], text) : [];
  }

  const value = ` AXValue='${text}'`;
  const staticText = (line: string) => /^\+*AXStaticText /u.test(line) && line.includes(value);
  if (part === 'label') {
    const label = tree.find((line) => staticText(line) || macName(line, text));
    return label ? macLanguage(label) : [];
  }
  if (part === 'option') {
    const list = tree.findIndex(
      (line) => /^\+*AX(?:List|Menu) /u.test(line) && macName(line, field),
    );
    const option = descendants(tree, list).find(
      (line) =>
        /^\+*AX(?:StaticText|MenuItem) /u.test(line) &&
        (line.includes(value) || macName(line, text)),
    );
    return option ? macLanguage(option) : [];
  }

  // Mac exposes the selected string in AXValue. Its language can be on the
  // owned text node when the combo itself has the field label's language.
  const index = tree.findIndex(
    (line) =>
      /^\+*AX(?:ComboBox|PopUpButton) /u.test(line) &&
      /\sAXFocused=(?:1|true)(?:\s|$)/u.test(line) &&
      line.includes(value),
  );
  const control = tree[index];
  if (control === undefined) return [];
  return macLanguage(descendants(tree, index).find(staticText) ?? control);
}
