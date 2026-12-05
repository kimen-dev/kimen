import { firstWeekday } from './ki-date-picker.week-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';

let findSubdivision: SubdivisionLookup | undefined;
let loading: Promise<boolean> | undefined;
let failures = 0;
const waiting = /* @__PURE__ */ new Set<() => void>();
const ignoreSubdivision = () => undefined;
const mayHaveSubdivisionOverride = /-(?:rg|sd)-/iu;

function loadSubdivisionLookup(): Promise<boolean> {
  return (loading ??= (
    failures > 0
      ? import('./ki-date-picker.subdivisions-retry')
      : import('./ki-date-picker.subdivisions')
  ).then(
    (module) => {
      findSubdivision = module.findSubdivisionRegion;
      for (const redraw of waiting) redraw();
      waiting.clear();
      return true;
    },
    () => {
      failures += 1;
      if (failures === 2) waiting.clear();
      else loading = undefined;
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

interface WeekStart {
  (language: string, override?: number): number;
  retry(event: Pick<Event, 'isTrusted'>): void;
  disconnect(): void;
}

export function createWeekStart(redraw: () => void): WeekStart {
  let attemptedLocale: string | undefined;
  const firstDay = (language: string, override?: number): number => {
    if (attemptedLocale !== language) attemptedLocale = undefined;
    waiting.delete(redraw);
    const first = webFirstWeekday(
      language,
      override,
      findSubdivision ??
        (() => {
          waiting.add(redraw);
          if (failures < 2 && attemptedLocale !== language) {
            attemptedLocale = language;
            void loadSubdivisionLookup();
          }
          return undefined;
        }),
    );
    // Leave the convention to Intl (or its Monday default) until the table is ready.
    const needsSubdivision = failures === 2 ? waiting.delete(redraw) : waiting.has(redraw);
    return needsSubdivision ? firstWeekday(language, override, '') : first;
  };
  firstDay.retry = (event: Pick<Event, 'isTrusted'>): void => {
    if (event.isTrusted && waiting.has(redraw)) void loadSubdivisionLookup();
  };
  firstDay.disconnect = (): void => {
    waiting.delete(redraw);
  };
  return firstDay;
}
