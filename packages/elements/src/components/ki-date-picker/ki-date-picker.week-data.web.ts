import { firstWeekday } from './ki-date-picker.week-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';

let findSubdivision: SubdivisionLookup | undefined;
let loading: Promise<void> | undefined;
const ignoreSubdivision = () => undefined;

export function prepareWeekData(language: string, override?: number): Promise<void> | undefined {
  if (findSubdivision || !/-(?:rg|sd)-/iu.test(language)) return undefined;
  let pending: Promise<void> | undefined;
  firstWeekday(language, override, language, () => {
    pending = loading ??= import('./ki-date-picker.subdivisions').then(
      (module) => {
        findSubdivision = module.findSubdivisionRegion;
      },
      () => {
        loading = undefined;
      },
    );
    return undefined;
  });
  return pending;
}

export function webFirstWeekday(language: string, override?: number): number {
  return firstWeekday(language, override, language, findSubdivision ?? ignoreSubdivision);
}
