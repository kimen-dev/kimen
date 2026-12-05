import { firstWeekday } from './ki-date-picker.week-data';
import type { SubdivisionLookup } from './ki-date-picker.week-data';
import { type SubdivisionData, createSubdivisionLookup } from './ki-date-picker.subdivisions';

// The self-contained MCP Apps build supplies the same emitted asset as text.
declare const KIMEN_INLINE_SUBDIVISION_JSON: string | undefined;

let findSubdivision: SubdivisionLookup | undefined;
let loading: Promise<boolean> | undefined;
const waiting = /* @__PURE__ */ new Set<() => void>();
const ignoreSubdivision = () => undefined;
const mayHaveSubdivisionOverride = /-(?:rg|sd)-/iu;

async function readSubdivisionData(): Promise<Partial<SubdivisionData> | undefined> {
  if (typeof KIMEN_INLINE_SUBDIVISION_JSON === 'string') {
    return JSON.parse(KIMEN_INLINE_SUBDIVISION_JSON) as Partial<SubdivisionData>;
  }
  // HTTP caches can store failed responses. Each attempted load must reach the server.
  const response = await fetch(new URL('./ki-date-picker.subdivisions.json', import.meta.url), {
    cache: 'no-store',
  });
  return response.ok ? ((await response.json()) as Partial<SubdivisionData>) : undefined;
}

function loadSubdivisionLookup(): Promise<boolean> {
  return (loading ??= readSubdivisionData()
    .catch(() => undefined)
    .then((data) => {
      loading = undefined;
      if (!data?.subdivisionCodes || !data.subdivisionRegions) return false;
      findSubdivision = createSubdivisionLookup(data.subdivisionCodes, data.subdivisionRegions);
      for (const redraw of waiting) redraw();
      waiting.clear();
      return true;
    }));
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
          if (attemptedLocale !== language) {
            attemptedLocale = language;
            void loadSubdivisionLookup();
          }
          return undefined;
        }),
    );
    // Leave the convention to Intl (or its Monday default) until the table is ready.
    return waiting.has(redraw) ? firstWeekday(language, override, '') : first;
  };
  firstDay.retry = (event: Pick<Event, 'isTrusted'>): void => {
    if (event.isTrusted && waiting.has(redraw)) void loadSubdivisionLookup();
  };
  firstDay.disconnect = (): void => {
    waiting.delete(redraw);
  };
  return firstDay;
}
