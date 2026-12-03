import { describe, expect, it } from 'vitest';
import { schedule } from './ki-time-slot-picker.schedule';
import {
  appointmentDay,
  appointmentFocus,
  appointmentSelection,
} from './ki-time-slot-picker.selection';

describe('Appointment selection transitions', () => {
  const first = '2026-12-01T10:00:00+01:00';
  const booked = '2026-12-01T11:00:00+01:00';
  const last = '2026-12-02T10:00:00+01:00';
  const days = schedule(
    [
      { start: first, available: true },
      { start: booked, available: false },
      { start: last, available: true },
    ],
    30,
    'en-GB',
    'Europe/Madrid',
  );

  it('reveals a saved appointment before retaining a browsed day', () => {
    expect(appointmentDay(days, last, days[0]?.id)?.id).toBe('2026-12-02');
    expect(appointmentDay(days, '', days[1]?.id)?.id).toBe('2026-12-02');
    expect(appointmentDay(days, booked, undefined)?.id).toBe('2026-12-01');
  });

  it('retains the original offset and rejects a booked or unchanged choice', () => {
    expect(appointmentSelection(days, first, '')?.start).toBe(first);
    expect(appointmentSelection(days, first, first)).toBeUndefined();
    expect(appointmentSelection(days, booked, '')).toBeUndefined();
  });

  it('uses the same eligible sequence for the initial stop and web movement', () => {
    const slots = days[0]?.slots ?? [];
    expect(appointmentFocus(slots, -1, 'first')?.start).toBe(first);
    expect(appointmentFocus(slots, 0, 'next')?.start).toBe(first);
  });
});
