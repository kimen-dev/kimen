// @spec:288-react-native-data-leaf
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { KiRelativeTime } from '@kimen/react-native/ki-relative-time';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { renderData } from './data-support.js';
import { state } from './support.js';

it('S1 suspends scheduled time in the background and refreshes once on return', async () => {
  jest.useFakeTimers({ now: new Date('2026-11-19T12:00:59Z') });
  const listeners = new Set<(status: AppStateStatus) => void>();
  const remove = jest.fn();
  const schedule = jest.spyOn(globalThis, 'setTimeout');
  const clear = jest.spyOn(globalThis, 'clearTimeout');
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') listeners.add(listener);
    return { remove };
  });
  const notifyState = (status: AppStateStatus) =>
    act(() => {
      for (const listener of listeners) listener(status);
    });
  try {
    const date = '2026-11-19T12:00:00Z';
    const absolute = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(date));
    const view = await renderData(<KiRelativeTime date={date} threshold={60} sync />);
    await notifyState('active');
    const tick = schedule.mock.calls.findIndex(([, delay]) => delay === 1_000);
    expect(tick).toBeGreaterThanOrEqual(0);
    const timer = schedule.mock.results[tick]?.value;
    await notifyState('background');
    expect(clear.mock.calls.some(([cleared]) => cleared === timer)).toBe(true);
    await act(() => {
      jest.advanceTimersByTime(2_000);
    });
    expect(screen.queryByText(absolute)).toBeNull();
    await notifyState('active');
    expect(screen.getByText(absolute)).toBeOnTheScreen();
    await view.unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});

it('S2 routes an accessibility event through the same single activation as touch', async () => {
  const activate = jest.fn();
  await renderData(
    <KiCalendar
      date="2026-11-18"
      view="day"
      locale="en-US"
      events={[{ id: 'release', title: 'Release review', start: '2026-11-18' }]}
      onKiEventActivate={activate}
    />,
    [calendar],
  );
  const event = screen.getByRole('button', { name: /Release review/u });
  await fireEvent(event, 'accessibilityTap');
  expect(activate).toHaveBeenCalledTimes(1);
  expect(activate).toHaveBeenLastCalledWith({ id: 'release' });
  await fireEvent.press(event);
  expect(activate).toHaveBeenCalledTimes(2);
});

it('S3 keeps day selection untouched by focus and changes it on activation', async () => {
  await renderData(<KiCalendar date="2026-11-18" view="week" locale="en-US" />, [calendar]);
  const find = (day: number) =>
    screen.getByRole('button', { name: `November ${String(day)}, 2026` });
  const next = find(19);
  await fireEvent(next, 'focus');
  expect(state(find(18)).selected).toBe(true);
  expect(state(next)).toMatchObject({ selected: false, disabled: false });
  await fireEvent.press(next);
  expect(state(find(18)).selected).toBe(false);
  expect(state(find(19)).selected).toBe(true);
});

it('S1 keeps the absolute date stable without the platform relative formatter', async () => {
  jest.useFakeTimers({ now: new Date('2026-11-19T12:00:59Z') });
  const schedule = jest.spyOn(globalThis, 'setTimeout');
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') listener('active');
    return { remove: jest.fn() };
  });
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'RelativeTimeFormat');
  Reflect.deleteProperty(Intl, 'RelativeTimeFormat');
  try {
    const date = '2026-11-19T12:00:00Z';
    const absolute = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(date));
    await renderData(<KiRelativeTime date={date} threshold={60} sync />);
    expect(screen.getByText(absolute)).toBeOnTheScreen();
    expect(schedule.mock.calls.some(([, delay]) => delay === 1_000)).toBe(false);
    await act(() => {
      jest.advanceTimersByTime(2_000);
    });
    expect(screen.getByText(absolute)).toBeOnTheScreen();
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'RelativeTimeFormat', descriptor);
    jest.useRealTimers();
  }
});
