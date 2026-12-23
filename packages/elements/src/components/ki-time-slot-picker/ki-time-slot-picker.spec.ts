import { expect, it } from 'vitest';
import {
  appointmentFormats,
  appointmentLabels,
  readSlots,
  schedule,
  supportedZone,
} from './ki-time-slot-picker.schedule';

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

it('adds both offsets to same-offset ranges for repeated local starts', () => {
  const zone = 'Europe/Madrid';
  const day = schedule(
    [
      { start: '2026-10-25T02:05:00+02:00', available: true },
      { start: '2026-10-25T02:05:00+01:00', available: true },
      { start: '2026-10-25T03:05:00+01:00', available: true },
    ],
    30,
    'en-GB',
    zone,
  )[0];
  if (!day) throw new Error('Expected the fall-back appointments');
  const formats = appointmentFormats('en-GB', zone);
  const ranges = day.slots.map((slot) => formats.range(slot, day.slots));
  expect(ranges[0]).toMatch(/02:05 GMT\+2.*02:35 GMT\+2/);
  expect(ranges[1]).toMatch(/02:05 GMT\+1.*02:35 GMT\+1/);
  expect(ranges[2]).toMatch(/^03:05.*03:35$/);
  expect(ranges[2]).not.toContain('GMT');
});

it.each(['es', 'es-MX', 'en-US', 'en-GB', 'de', 'ja', 'zh-TW', 'ar-EG', 'fa'])(
  'writes the range of %s with the same times as the buttons',
  (locale) => {
    const day = schedule(
      [{ start: '2026-12-01T04:00:00Z', available: true }],
      30,
      locale,
      'UTC',
    )[0];
    if (!day?.slots[0]) throw new Error('Expected the appointment');
    const formats = appointmentFormats(locale, 'UTC');
    const [button] = appointmentLabels(day.slots, formats);
    const range = formats.range(day.slots[0], day.slots);
    expect(range).toBe(`${button ?? ''} – ${formats.time(day.slots[0].to)}`);
  },
);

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
