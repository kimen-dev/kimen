import { firstWeekday } from './ki-date-picker.week-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';

let findSubdivision: SubdivisionLookup | undefined;
let loading: Promise<boolean> | undefined;
const ignoreSubdivision = () => undefined;
const mayHaveSubdivisionOverride = /-(?:rg|sd)-/iu;

function loadSubdivisionLookup(): Promise<boolean> {
  return (loading ??= import('./ki-date-picker.subdivisions').then(
    (module) => {
      findSubdivision = module.findSubdivisionRegion;
      return true;
    },
    () => {
      loading = undefined;
      return false;
    },
  ));
}

export function prepareWeekData(language: string, override?: number): Promise<boolean> | undefined {
  if (findSubdivision || !mayHaveSubdivisionOverride.test(language)) return undefined;
  let pending: Promise<boolean> | undefined;
  firstWeekday(
    language,
    override,
    language,
    () => {
      pending = loadSubdivisionLookup();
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

export class WebWeekData {
  // Keep the fallback while the request is pending and for this instance after failure.
  #fallback = false;
  #redraw: () => void;

  constructor(redraw: () => void) {
    this.#redraw = redraw;
  }

  #resolve: SubdivisionLookup = (value, region, suffix) => {
    if (this.#fallback) return undefined;
    if (findSubdivision) return findSubdivision(value, region, suffix);
    this.#fallback = true;
    void loadSubdivisionLookup().then((loaded) => {
      if (loaded) {
        this.#fallback = false;
        this.#redraw();
      }
    });
    return undefined;
  };

  firstDay(language: string, override?: number): number {
    return firstWeekday(
      language,
      override,
      language,
      this.#resolve,
      mayHaveSubdivisionOverride.test(language),
    );
  }
}
