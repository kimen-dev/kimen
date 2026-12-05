import { firstWeekday } from './ki-date-picker.week-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';

let findSubdivision: SubdivisionLookup | undefined;
let loading: Promise<boolean> | undefined;
const ignoreSubdivision = () => undefined;
const mayHaveSubdivisionOverride = /-(?:rg|sd)-/iu;

export function prepareWeekData(language: string, override?: number): Promise<boolean> | undefined {
  if (findSubdivision || !mayHaveSubdivisionOverride.test(language)) return undefined;
  let pending: Promise<boolean> | undefined;
  firstWeekday(
    language,
    override,
    language,
    () => {
      pending = loading ??= import('./ki-date-picker.subdivisions').then(
        (module) => {
          findSubdivision = module.findSubdivisionRegion;
          return true;
        },
        () => {
          loading = undefined;
          return false;
        },
      );
      return undefined;
    },
    true,
  );
  return pending;
}

export function webFirstWeekday(language: string, override?: number, fallbackOnly = false): number {
  return firstWeekday(
    language,
    override,
    language,
    fallbackOnly ? ignoreSubdivision : (findSubdivision ?? ignoreSubdivision),
    mayHaveSubdivisionOverride.test(language),
  );
}

export class WebWeekData {
  // Undefined means no request. False pins the fallback while pending and after failure.
  #exact?: boolean;

  firstDay(language: string, override?: number): number {
    return webFirstWeekday(language, override, this.#exact === false);
  }

  load(language: string, override: number | undefined, update: () => void): void {
    if (this.#exact !== undefined) return;
    const request = prepareWeekData(language, override);
    if (!request) return;
    this.#exact = false;
    void request.then((loaded) => {
      this.#exact = loaded;
      if (loaded) update();
    });
  }
}
