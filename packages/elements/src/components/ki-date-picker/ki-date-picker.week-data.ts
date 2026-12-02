import { firstWeekdayForRegion } from './ki-date-picker.dates.js';

// Native-only tag resolver for CLDR 48.0.0 supplemental/weekData.json.
// https://github.com/unicode-org/cldr-json/blob/48.0.0/cldr-json/cldr-core/supplemental/weekData.json
export function nativeFirstWeekday(locale: string): number {
  const region = /^[a-z]{2,8}(?:-[a-z]{3}){0,3}(?:-[a-z]{4})?-([a-z]{2}|[0-9]{3})(?=-|$)/iu
    .exec(locale)?.[1]
    ?.toUpperCase();
  return firstWeekdayForRegion(region ?? '');
}
