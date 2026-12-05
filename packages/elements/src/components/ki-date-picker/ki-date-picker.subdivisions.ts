import { subdivisionCodes, subdivisionRegions } from './ki-date-picker.subdivision-data';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function findSubdivisionRegion(
  value: string,
  region: string,
  suffix: string,
): string | undefined {
  const alias = subdivisionRegions[value];
  if (alias) return alias;
  let shape = '';
  let rank = 0;
  for (const character of suffix) {
    const decimal = character <= '9';
    shape += decimal ? '0' : 'a';
    rank = rank * (decimal ? 10 : 26) + character.charCodeAt(0) - (decimal ? 48 : 97);
  }

  // Decode sorted ranks from their variable-length differences.
  let position = 0;
  let gap = 0;
  let shift = 0;
  for (const character of subdivisionCodes[region]?.[shape] ?? '') {
    const digit = alphabet.indexOf(character);
    gap |= (digit & 31) << shift;
    if (digit >= 32) {
      shift += 5;
    } else {
      position += gap;
      if (position >= rank) return position === rank ? region : undefined;
      gap = shift = 0;
    }
  }
  return undefined;
}
