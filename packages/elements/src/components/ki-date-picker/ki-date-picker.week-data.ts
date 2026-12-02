import { firstWeekdayForRegion } from './ki-date-picker.dates.js';

// Native-only tag resolver for CLDR 48.0.0 supplemental/weekData.json.
// https://github.com/unicode-org/cldr-json/blob/48.0.0/cldr-json/cldr-core/supplemental/weekData.json
const regionTag = /^[a-z]{2,8}(?:-[a-z]{3}){0,3}(?:-[a-z]{4})?-([a-z]{2}|[0-9]{3})(?=-|$)/iu;
const deprecatedRegions = new Map([
  ['BU', 'MM'],
  ['RH', 'ZW'],
  ['YD', 'YE'],
  ['JT', 'UM'],
  ['MI', 'UM'],
  ['NT', 'SA'],
  ['PU', 'UM'],
  ['PZ', 'PA'],
  ['WK', 'UM'],
]);
const weekdays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function weekStartFromTag(locale: string): number {
  const tag = locale.toLowerCase();
  const publicTag = tag.split('-x-')[0] ?? tag;
  const unicodeExtension = /-u-([a-z0-9]{2,8}(?:-[a-z0-9]{2,8})*)/u.exec(publicTag)?.[1] ?? '';
  const fw = /(?:^|-)fw-(sun|mon|tue|wed|thu|fri|sat)(?=$|-[a-z0-9]{2}(?:-|$))/u.exec(
    unicodeExtension,
  )?.[1];
  if (fw !== undefined) return weekdays.indexOf(fw);
  if (
    /(?:^|-)rg(?:-|$)/u.test(unicodeExtension) ||
    /^[0-9]{3}$/u.test(regionTag.exec(tag)?.[1] ?? '')
  )
    return 1;

  let canonical = locale;
  try {
    if (typeof Intl.getCanonicalLocales === 'function') {
      canonical = Intl.getCanonicalLocales(locale)[0] ?? locale;
    }
  } catch {
    // Some native engines reject or preserve deprecated region spellings.
  }
  const region = regionTag.exec(canonical)?.[1]?.toUpperCase() ?? '';
  return firstWeekdayForRegion(deprecatedRegions.get(region) ?? region);
}

export function nativeFirstWeekday(language: string, source: string, override?: number): number {
  if (override !== undefined && Number.isInteger(override) && override >= 0 && override <= 6) {
    return override;
  }
  if (typeof Intl.Locale === 'function') {
    const locale: Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    } = new Intl.Locale(language);
    const first = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay;
    if (first !== undefined) return first % 7;
  }
  return weekStartFromTag(source);
}
