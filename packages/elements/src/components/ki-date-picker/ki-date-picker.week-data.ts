import {
  languageDays,
  likelyAliasTerritories,
  regionDays,
  scriptWeekdays,
  splitRegions,
  subdivisionWeekRegions,
} from './ki-date-picker.likely-data.js';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// Code zero is an unlisted region or language. The remaining codes map to weekdays.
const days = [1, 1, 0, 5, 6];
const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const baseTag = /^([a-z]{2,8})(?:-[a-z]{3}){0,3}(?:-([a-z]{4}))?(?:-([a-z]{2}|\d{3}))?(?=-|$)/u;

function regionCode(region: string): number {
  const index = region.length === 2 ? parseInt(region, 36) : 36 ** 2 + Number(region);
  return (alphabet.indexOf(regionDays.charAt(index >> 1)) >> ((index & 1) * 3)) & 7;
}

function regionWeekday(region: string, primary = '', key = primary): number {
  const candidates = splitRegions[region];
  if (candidates) {
    const preferred = likelyAliasTerritories[key] ?? likelyAliasTerritories[primary];
    if (preferred && candidates.includes(preferred)) region = preferred;
  }
  return days[regionCode(region)] ?? 1;
}

let decodedLanguageDays: Uint8Array | undefined;
function decodeLanguageDays(): Uint8Array {
  const codes = new Uint8Array(26 ** 2 + 26 ** 3);
  languageDays.forEach((gaps, index) => {
    let rank = 0;
    let shift = 0;
    for (const character of gaps) {
      const digit = alphabet.indexOf(character);
      rank += (digit & 31) << shift;
      if (digit >= 32) {
        shift += 5;
      } else {
        codes[rank] = index + 2;
        shift = 0;
      }
    }
  });
  return codes;
}

function likelyWeekday(primary: string, key: string): number {
  const specific = scriptWeekdays[key];
  if (specific !== undefined) return days[specific] ?? 1;
  if (!/^[a-z]{2,3}$/u.test(primary)) return 1;
  let index = 0;
  for (const letter of primary) index = index * 26 + letter.charCodeAt(0) - 97;
  if (primary.length === 3) index += 26 ** 2;
  decodedLanguageDays ??= decodeLanguageDays();
  return days[decodedLanguageDays[index] ?? 0] ?? 1;
}

function canonicalTag(tag: string): string {
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? tag;
  } catch {
    // Older engines may reject deprecated spellings that the CLDR tables recognize.
    return tag;
  }
}

export type SubdivisionLookup = (
  value: string,
  region: string,
  suffix: string,
) => string | undefined;

let subdivisionLookup: SubdivisionLookup = (value, region) =>
  subdivisionWeekRegions[value] ?? region;

export function setSubdivisionLookup(lookup: SubdivisionLookup): void {
  subdivisionLookup = lookup;
}

function overrideTerritory(
  value = '',
  findSubdivision: SubdivisionLookup,
  wholeRegion?: boolean,
): string | undefined {
  const [, region, suffix = ''] = /^([a-z]{2}|\d{3})([a-z0-9]+)$/u.exec(value) ?? [];
  if (!region || !regionCode(region)) return undefined;
  const canonicalRegion = suffix === 'zzzz' ? value : findSubdivision(value, region, suffix);
  if (canonicalRegion?.endsWith('zzzz'))
    return wholeRegion ? canonicalRegion.slice(0, -4) : undefined;
  return canonicalRegion;
}

type WeekKeywords = Partial<Record<'fw' | 'rg' | 'ca' | 'sd', string>> &
  Record<string, string | undefined>;

function weekStartFromTag(
  source: string,
  language: { maximize?(): Intl.Locale } | undefined,
  findSubdivision: SubdivisionLookup,
  engineFirstDay?: number,
): number {
  const tag = canonicalTag(source).toLowerCase().split('-x-')[0] ?? '';
  const unicode = /-u((?:-[a-z0-9]{2,8})+)/u.exec(tag)?.[1] ?? '';
  const keywords: WeekKeywords = {};
  for (const [, key = '', type = ''] of unicode.matchAll(/-([a-z0-9]{2})((?:-[a-z0-9]{3,8})*)/gu)) {
    keywords[key] ??= type.slice(1);
  }
  if (engineFirstDay !== undefined && !keywords.rg && !keywords.sd) return engineFirstDay % 7;
  const firstDay = weekdays.indexOf(keywords.fw ?? '');
  if (firstDay >= 0) return firstDay;

  const [, primary = '', script, region] = baseTag.exec(tag) ?? [];
  const key = script ? `${primary}-${script}` : primary;
  const regionOverride = overrideTerritory(keywords.rg, findSubdivision, true);
  if (regionOverride) return regionWeekday(regionOverride, primary, key);
  if (keywords.ca === 'iso8601') return 1;

  const territory = region ?? overrideTerritory(keywords.sd, findSubdivision);
  if (territory) return regionWeekday(territory, primary, key);

  const likely = language?.maximize?.().region?.toLowerCase();
  if (likely) return regionWeekday(likely);
  return likelyWeekday(primary, key);
}

interface WeekInfo {
  firstDay: number;
}

export function firstWeekday(
  language: string,
  override?: number,
  source = language,
  findSubdivision: SubdivisionLookup = subdivisionLookup,
  validateOverrides = false,
): number {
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
  if (first !== undefined && !validateOverrides) return first % 7;
  return weekStartFromTag(source, locale, findSubdivision, first);
}
