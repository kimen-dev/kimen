/**
 * The form in which searches compare text: lower case, without the diacritics
 * of Latin letters. Marks of other scripts stay, because there they tell
 * letters apart («и» and «й», «か» and «が»).
 */
export function foldSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{Mark}+/gu, '$1')
    .normalize('NFC');
}
