import { describe, expect, it } from 'vitest';
import { calendarDraft, completedDateDraft, pickDate } from './ki-date-picker.selection';

describe('Calendar selection transitions', () => {
  const bounds = ['2026-11-12', '2026-11-30'] as const;

  it('starts the view at the saved start or clamps today to the allowed period', () => {
    expect(calendarDraft('2026-11-16/2026-11-20', '2026-12-05', ...bounds)).toEqual({
      active: '2026-11-16',
      draft: '2026-11-16/2026-11-20',
    });
    expect(calendarDraft(undefined, '2026-12-05', ...bounds)).toEqual({
      active: '2026-11-30',
      draft: '',
    });
  });

  it('stages the first end, sorts the range and rejects dates outside the bounds', () => {
    expect(pickDate('2026-11-11', '', 'range', ...bounds)).toBeUndefined();
    const start = pickDate('2026-11-20', '', 'range', ...bounds);
    expect(completedDateDraft(start, 'range')).toBeUndefined();
    const range = pickDate('2026-11-16', start, 'range', ...bounds);
    expect(completedDateDraft(range, 'range')).toBe('2026-11-16/2026-11-20');
    expect(pickDate('2026-11-26', range, 'range', ...bounds)).toBe('2026-11-26');
    expect(completedDateDraft('2026-11-26', 'single')).toBe('2026-11-26');
  });
});
