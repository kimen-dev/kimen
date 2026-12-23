/**
 * The form in which searches compare text: lower case, without the diacritics
 * of Latin letters. Marks of other scripts stay, because there they tell
 * letters apart («и» and «й», «か» and «が»). The two lower forms of the Greek
 * sigma match, so a letter folds the same alone and at the end of a word.
 */
export function foldSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{Mark}+/gu, '$1')
    .normalize('NFC')
    .replaceAll('ς', 'σ');
}

/**
 * Where `query` first occurs in `text` when both are compared folded, as
 * offsets into the original `text`, to mark the match. A letter and its marks
 * stay together whether they are composed or not.
 */
export function findFoldedRange(text: string, query: string): [number, number] | undefined {
  const wanted = foldSearchText(query);
  if (!wanted) return undefined;
  let folded = '';
  const starts: number[] = [];
  const ends: number[] = [];
  for (const match of text.matchAll(/\P{Mark}\p{Mark}*|\p{Mark}+/gu)) {
    const [letter] = match;
    const form = foldSearchText(letter);
    // One entry for each code unit of the folded letter, where it came from.
    starts.push(...Array<number>(form.length).fill(match.index));
    ends.push(...Array<number>(form.length).fill(match.index + letter.length));
    folded += form;
  }
  const from = folded.indexOf(wanted);
  if (from < 0) return undefined;
  const start = starts[from];
  const end = ends[from + wanted.length - 1];
  return start === undefined || end === undefined ? undefined : [start, end];
}
