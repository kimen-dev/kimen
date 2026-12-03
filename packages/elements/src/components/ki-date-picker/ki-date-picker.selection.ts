import { clampDate, inBounds, rangeValue, type DatePickerMode } from './ki-date-picker.dates';

export function calendarDraft(
  saved: string | undefined,
  today: string,
  min: string | undefined,
  max: string | undefined,
): { draft: string; active: string } {
  const draft = saved ?? '';
  return { draft, active: clampDate(draft ? draft.slice(0, 10) : today, min, max) };
}

export function pickDate(
  date: string,
  draft: string | undefined,
  mode: DatePickerMode,
  min: string | undefined,
  max: string | undefined,
): string | undefined {
  if (!inBounds(date, min, max)) return undefined;
  return mode === 'range' && draft && !draft.includes('/') ? rangeValue(draft, date) : date;
}

export function completedDateDraft(
  draft: string | undefined,
  mode: DatePickerMode,
): string | undefined {
  return draft && (mode !== 'range' || draft.includes('/')) ? draft : undefined;
}
