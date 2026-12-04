import {
  subdivisionCodes,
  subdivisionTerritories,
  validRegions,
} from './ki-date-picker.region-data.js';

import {
  fridayRegions,
  languageWeekdays,
  likelyAliasTerritories,
  multiRegion,
  saturdayRegions,
  scriptWeekdays,
  sundayRegions,
} from './ki-date-picker.likely-data.js';

// Each packed character stores three two-bit week starts. Index common language
// subtags in base 26, with two-letter tags first and three-letter tags after them.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const days = [1, 0, 5, 6];
function likelyWeekday(primary: string, key: string): number {
  const specific = scriptWeekdays[key];
  if (specific !== undefined) return days[specific] ?? 1;
  if (!/^[a-z]{2,3}$/u.test(primary)) return 1;
  let index = 0;
  for (const letter of primary) index = index * 26 + letter.charCodeAt(0) - 97;
  if (primary.length === 3) index += 26 ** 2;
  const packed = alphabet.indexOf(languageWeekdays.charAt(Math.floor(index / 3)));
  return days[(packed >> ((index % 3) * 2)) & 3] ?? 1;
}
const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const baseTag = /^([a-z]{2,8})(?:-[a-z]{3}){0,3}(?:-([a-z]{4}))?(?:-([a-z]{2}|\d{3}))?(?=-|$)/u;

function contains(set: string, value: string): boolean {
  return ` ${set} `.includes(` ${value} `);
}

function regionWeekday(region: string, primary = '', key = primary): number {
  const preferred = likelyAliasTerritories[key] ?? likelyAliasTerritories[primary];
  const candidates = multiRegion[region];
  if (preferred && candidates && contains(candidates, preferred)) region = preferred;
  if (contains(sundayRegions, region)) return 0;
  if (contains(saturdayRegions, region)) return 6;
  return contains(fridayRegions, region) ? 5 : 1;
}

function canonicalTag(tag: string): string {
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? tag;
  } catch {
    // Older engines may reject deprecated spellings that the CLDR tables recognize.
    return tag;
  }
}

function overrideTerritory(value: string): string | undefined {
  const [, region, subdivision] = /^([a-z]{2}|\d{3})([a-z0-9]+)$/u.exec(value) ?? [];
  if (!region || !subdivision) return undefined;
  if (subdivision === 'zzzz') return validRegions.split(' ').includes(region) ? region : undefined;
  const alias = subdivisionTerritories[value];
  if (alias) return alias;
  let shape = '';
  let rank = 0;
  for (const character of subdivision) {
    const decimal = character <= '9';
    shape += decimal ? '0' : 'a';
    rank = rank * (decimal ? 10 : 26) + character.charCodeAt(0) - (decimal ? 48 : 97);
  }

  // Each CLDR subdivision group stores sorted ranks as variable-length gaps.
  // Characters in the upper half of the alphabet continue the current gap.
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

function weekStartFromTag(source: string, language?: { maximize?(): Intl.Locale }): number {
  const tag = canonicalTag(source).toLowerCase().split('-x-')[0] ?? '';
  const unicode = /-u((?:-[a-z0-9]{2,8})+)/u.exec(tag)?.[1] ?? '';
  const keywords = new Map<string, string>();
  for (const [, key = '', type = ''] of unicode.matchAll(/-([a-z0-9]{2})((?:-[a-z0-9]{3,8})*)/gu)) {
    if (!keywords.has(key)) keywords.set(key, type.slice(1));
  }
  const firstDay = weekdays.indexOf(keywords.get('fw') ?? '');
  if (firstDay !== -1) return firstDay;

  const [, primary = '', script, region] = baseTag.exec(tag) ?? [];
  const key = script ? `${primary}-${script}` : primary;
  const regionOverride = overrideTerritory(keywords.get('rg') ?? '');
  if (regionOverride) return regionWeekday(regionOverride, primary, key);
  if (keywords.get('ca') === 'iso8601') return 1;

  if (region) return regionWeekday(region, primary, key);

  const subdivision = overrideTerritory(keywords.get('sd') ?? '');
  if (subdivision) return regionWeekday(subdivision, primary, key);

  const likely = language?.maximize?.().region?.toLowerCase();
  if (likely) return regionWeekday(likely);
  return likelyWeekday(primary, key);
}

interface WeekInfo {
  firstDay: number;
}

export function firstWeekday(language: string, override?: number, source = language): number {
  if (override !== undefined && Number.isInteger(override) && override >= 0 && override <= 6) {
    return override;
  }
  const locale:
    | (Intl.Locale & {
        getWeekInfo?: () => WeekInfo;
        weekInfo?: WeekInfo;
      })
    | undefined = typeof Intl.Locale === 'function' ? new Intl.Locale(language) : undefined;
  const first = (locale?.getWeekInfo?.() ?? locale?.weekInfo)?.firstDay;
  return first === undefined ? weekStartFromTag(source, locale) : first % 7;
}
