import { foldSearchText } from '../../utils/search-text.js';

export type ComboboxFilter = 'contains' | 'starts-with' | 'none';

// Both forms of the Greek sigma match: a lone letter folds to the medial one.
const fold = (text: string): string => foldSearchText(text).replaceAll('ς', 'σ');

/** Whether two texts are the same answer: case and Unicode encoding aside. */
export function sameText(left: string, right: string): boolean {
  return left.normalize('NFC').toLowerCase() === right.normalize('NFC').toLowerCase();
}

/**
 * The searchable form of a label, with the range of the original text each of
 * its UTF-16 units comes from. Folding can drop marks and lengthen letters, so
 * a match found in the folded text is mapped back before it is highlighted.
 */
function foldLabel(label: string) {
  let text = '';
  const starts: number[] = [];
  const ends: number[] = [];
  // A letter and its marks fold together. No Intl.Segmenter: React Native
  // shares this module and its engine has none.
  for (const { 0: letter, index } of label.matchAll(/\P{Mark}\p{Mark}*|\p{Mark}+/gu)) {
    const folded = fold(letter);
    text += folded;
    starts.push(...Array<number>(folded.length).fill(index));
    ends.push(...Array<number>(folded.length).fill(index + letter.length));
  }
  return { text, starts, ends };
}

export function labelMatcher(query: string, filter: ComboboxFilter) {
  const text = query.trim();
  if (filter === 'none' || text === '') {
    return () => [0, 0] as const;
  }

  const needle = foldLabel(text).text;
  return (label: string): readonly [number, number] | null => {
    const folded = foldLabel(label);
    const start = folded.text.indexOf(needle);
    if (start < 0 || (filter === 'starts-with' && start !== 0)) return null;
    return [folded.starts[start] ?? 0, folded.ends[start + needle.length - 1] ?? 0];
  };
}

/**
 * The label or value the query names when a person leaves it typed: the same
 * text first, else the only one that differs from it in accents alone. A free
 * entry keeps its accents, so it never takes the second step.
 */
export function namedChoice<T>(
  query: string,
  choices: readonly T[],
  text: (choice: T) => string,
  ignoreAccents: boolean,
): T | undefined {
  const exact = choices.find((choice) => sameText(text(choice), query));
  if (exact !== undefined || !ignoreAccents) return exact;
  const needle = foldLabel(query).text;
  const near = choices.filter((choice) => foldLabel(text(choice)).text === needle);
  return near.length === 1 ? near[0] : undefined;
}

function stringsFromAttribute(text: string): string[] {
  if (text.trimStart().startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
        return parsed;
      }
    } catch {
      // An ordinary string value may also start with a bracket.
    }
  }
  return text === '' ? [] : [text];
}

export function normalizedValues(
  value: string | string[] | undefined,
  multiple: boolean,
): string[] {
  if (!multiple) {
    const first = Array.isArray(value) ? value[0] : value;
    return first ? [first] : [];
  }
  const values = typeof value === 'string' ? stringsFromAttribute(value) : (value ?? []);
  return [...new Set(values)];
}

export function offerCustom(
  query: string,
  options: readonly { label: string; value: string }[],
  selected: readonly string[],
): string | null {
  const value = query.trim();
  if (value === '') return null;
  // Accents tell submitted strings apart, so only they keep the offer open.
  const known = options.some(
    (option) => sameText(option.label, value) || sameText(option.value, value),
  );
  return known || selected.some((selection) => sameText(selection, value)) ? null : value;
}

export function sameSelection(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}
