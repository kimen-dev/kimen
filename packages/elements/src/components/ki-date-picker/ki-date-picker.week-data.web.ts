import { firstWeekday } from './ki-date-picker.week-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';

let findSubdivision: SubdivisionLookup | undefined;
let loading: Promise<boolean> | undefined;
let failures = 0;
const waiting = /* @__PURE__ */ new Set<() => void>();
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
  webFirstWeekday(language, override, () => {
    pending = loadSubdivisionLookup();
  });
  return pending;
}

export function webFirstWeekday(
  language: string,
  override?: number,
  onMissingSubdivision?: () => void,
): number {
  const resolution = { needsSubdivision: false };
  const first = firstWeekday(
    language,
    override,
    language,
    findSubdivision ??
      (() => {
        resolution.needsSubdivision = true;
        onMissingSubdivision?.();
        return undefined;
      }),
    mayHaveSubdivisionOverride.test(language),
  );
  // Use the engine's convention while exact subdivision data is unavailable.
  return resolution.needsSubdivision ? firstWeekday(language, override, '') : first;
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
    return webFirstWeekday(language, override, () => {
      if (failures === 2) return;
      waiting.add(redraw);
      if (attemptedLocale !== language) {
        attemptedLocale = language;
        void loadSubdivisionLookup();
      }
    });
  };
  firstDay.retry = (event: Pick<Event, 'isTrusted'>): void => {
    if (event.isTrusted && waiting.has(redraw)) void loadSubdivisionLookup();
  };
  firstDay.disconnect = (): void => {
    waiting.delete(redraw);
  };
  return firstDay;
}
