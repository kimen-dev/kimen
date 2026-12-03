import { expect, it } from 'vitest';
import { calendarAnchor, calendarEventTiming, calendarView } from './ki-calendar.dates';

it('keeps a valid selected day and defaults invalid anchors and view names', () => {
  expect(calendarAnchor('2026-11-18')).toBe('2026-11-18');
  expect(calendarAnchor('2026-11-31', new Date(2026, 10, 18, 12))).toBe('2026-11-18');
  expect(calendarView('week')).toBe('week');
  expect(calendarView('year')).toBe('month');
});

it('uses the ending time only on the last local day of an overnight event', () => {
  const endTime = new Date(2026, 10, 19, 2);
  const event = {
    id: 'release',
    title: 'Release',
    start: '2026-11-18T14:30',
    first: '2026-11-18',
    last: '2026-11-19',
    time: new Date(2026, 10, 18, 14, 30),
    endTime,
  };
  const time = new Intl.DateTimeFormat('es-ES', { timeStyle: 'short' });
  const labels = {
    allDayLabel: 'All day',
    continuesLabel: 'Continues',
    continuesUntilLabel: 'Until {time}',
  };
  expect(calendarEventTiming(event, '2026-11-19', time, labels)).toBe('Until 2:00');
});
