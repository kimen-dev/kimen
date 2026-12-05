import { subdivisionCodes, subdivisionRegions } from './ki-date-picker.subdivision-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export interface SubdivisionData {
  subdivisionCodes: typeof subdivisionCodes;
  subdivisionRegions: typeof subdivisionRegions;
}

export function createSubdivisionLookup(
  codes: SubdivisionData['subdivisionCodes'],
  regions: SubdivisionData['subdivisionRegions'],
): SubdivisionLookup {
  return (value, region, suffix) => {
    const alias = regions[value];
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
    for (const character of codes[region]?.[shape] ?? '') {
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
  };
}

export const findSubdivisionRegion = /* @__PURE__ */ createSubdivisionLookup(
  subdivisionCodes,
  subdivisionRegions,
);
