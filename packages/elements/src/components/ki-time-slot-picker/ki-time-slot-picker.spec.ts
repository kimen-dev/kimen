import { expect, it } from 'vitest';
import { readSlots, schedule, supportedZone } from './ki-time-slot-picker.schedule';

it('sorts appointments by instant and groups by the displayed day', () => {
  const slots = [
    { start: '2026-12-01T23:30:00Z', available: true },
    { start: '2026-12-01T09:00:00Z', available: false },
  ];
  const days = schedule(slots, 30, 'en-GB', 'Europe/Madrid');
  expect(days.map((day) => day.id)).toEqual(['2026-12-01', '2026-12-02']);
  expect(days[0]?.slots[0]?.available).toBe(false);
  expect(days[1]?.slots[0]?.to.toISOString()).toBe('2026-12-02T00:00:00.000Z');
});

it('rejects invalid instants and reversed ranges, and keeps only one identical start', () => {
  const valid = { start: '2026-12-01T09:00:00Z', available: true };
  const days = schedule(
    [
      { start: '2026-12-01T09:00:00', available: true },
      { start: '2026-02-30T09:00:00Z', available: true },
      { start: '2026-12-01T10:00:00Z', end: valid.start, available: true },
      valid,
      { start: '2026-12-01T10:00:00+01:00', available: true },
      valid,
    ],
    30,
    'en-GB',
    'UTC',
  );
  expect(days.flatMap(({ slots }) => slots.map(({ start }) => start))).toEqual([valid.start]);
});

it('accepts structurally valid slot JSON and falls back on invalid input', () => {
  expect(readSlots('[')).toEqual([]);
  expect(readSlots('{"start":"never"}')).toEqual([]);
  expect(readSlots('[{"start":"later","available":false},{"start":42}]')).toEqual([
    { start: 'later', end: undefined, available: false },
  ]);
  expect(supportedZone('Europe/Madrid')).toBe('Europe/Madrid');
  expect(supportedZone('Not/AZone')).toBeUndefined();
});
