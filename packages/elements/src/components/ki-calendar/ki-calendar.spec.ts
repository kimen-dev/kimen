// @spec:234-ki-calendar
import { describe, expect, it, vi } from 'vitest';
import { calendarPeriod, eventsInDay, parseCalendarEvent } from './ki-calendar.dates';

describe('calendar periods', () => {
  it('uses the first weekday and an exclusive end for week and month ranges', () => {
    expect(calendarPeriod('2026-11-01', 'week', 1).range).toEqual({
      start: '2026-10-26',
      end: '2026-11-02',
    });
    expect(calendarPeriod('2024-02-29', 'month', 0).range).toEqual({
      start: '2024-02-01',
      end: '2024-03-01',
    });
  });
});

describe('calendar events', () => {
  it('includes events crossing midnight and excludes an end at midnight', () => {
    const event = parseCalendarEvent({
      id: '1',
      title: 'Release',
      start: '2026-11-17T23:00',
      end: '2026-11-19T00:00',
    });
    expect(event).toBeDefined();
    if (!event) throw new Error('Missing overnight event');
    expect(eventsInDay([event], '2026-11-18')).toHaveLength(1);
    expect(eventsInDay([event], '2026-11-19')).toHaveLength(0);
  });

  it('keeps unscheduled end dates optional and rejects impossible or reverse dates', () => {
    expect(parseCalendarEvent({ id: '1', title: 'Release', start: '2026-02-30' })).toBeUndefined();
    expect(
      parseCalendarEvent({ id: '1', title: 'Release', start: '2026-11-19', end: '2026-11-18' }),
    ).toBeUndefined();
    expect(
      parseCalendarEvent({ id: '1', title: 'Release', start: '2026-11-19' })?.time,
    ).toBeUndefined();
  });
});

it('S7: excludes an end at the first instant of a day whose midnight was skipped', () => {
  vi.stubEnv('TZ', 'America/Sao_Paulo');
  try {
    expect(new Date('2018-11-04T01:00:00-02:00').getHours()).toBe(1);
    const event = parseCalendarEvent({
      id: 'release',
      title: 'Release',
      start: '2018-11-03T23:00:00-03:00',
      end: '2018-11-04T01:00:00-02:00',
    });
    if (!event) throw new Error('Expected the timed event to be valid');
    expect(eventsInDay([event], '2018-11-03')).toHaveLength(1);
    expect(eventsInDay([event], '2018-11-04')).toHaveLength(0);
    expect(
      parseCalendarEvent({
        id: 'maintenance',
        title: 'Maintenance',
        start: '2018-11-03',
        end: '2018-11-04',
      })?.last,
    ).toBe('2018-11-03');
  } finally {
    vi.unstubAllEnvs();
  }
});
