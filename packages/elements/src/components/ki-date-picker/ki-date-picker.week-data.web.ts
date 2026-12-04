import { firstWeekday } from './ki-date-picker.week-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';

let findSubdivision: SubdivisionLookup | undefined;
let loading: Promise<void> | undefined;
const ignoreSubdivision = () => undefined;
const mayHaveSubdivisionOverride = /-(?:rg|sd)-/iu;

export function prepareWeekData(language: string, override?: number): Promise<void> | undefined {
  if (findSubdivision || !mayHaveSubdivisionOverride.test(language)) return undefined;
  let pending: Promise<void> | undefined;
  firstWeekday(
    language,
    override,
    language,
    () => {
      pending = loading ??= import('./ki-date-picker.subdivisions').then(
        (module) => {
          findSubdivision = module.findSubdivisionRegion;
        },
        () => {
          loading = undefined;
        },
      );
      return undefined;
    },
    true,
  );
  return pending;
}

export function webFirstWeekday(language: string, override?: number): number {
  return firstWeekday(
    language,
    override,
    language,
    findSubdivision ?? ignoreSubdivision,
    mayHaveSubdivisionOverride.test(language),
  );
}
