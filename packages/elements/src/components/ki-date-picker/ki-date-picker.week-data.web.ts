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

export function webFirstWeekday(
  language: string,
  override?: number,
  lookup = findSubdivision ?? ignoreSubdivision,
): number {
  return firstWeekday(
    language,
    override,
    language,
    lookup,
    mayHaveSubdivisionOverride.test(language),
  );
}

export function createWeekStart(redraw: () => void) {
  let attemptedLocale: string | undefined;
  return (language: string, override?: number): number => {
    if (attemptedLocale !== language) attemptedLocale = undefined;
    const state = { unresolved: false };
    const first = webFirstWeekday(
      language,
      override,
      findSubdivision ??
        (() => {
          state.unresolved = true;
          return undefined;
        }),
    );
    if (!state.unresolved) return first;
    if (attemptedLocale === undefined) {
      attemptedLocale = language;
      void loadSubdivisionLookup().then((loaded) => {
        if (loaded && attemptedLocale === language) redraw();
      });
    }
    // Leave the convention to Intl (or its Monday default) until the table is ready.
    return firstWeekday(language, override, '');
  };
}
