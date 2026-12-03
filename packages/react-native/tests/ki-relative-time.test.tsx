// @native:ki-relative-time
// @spec:093-ki-format
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { KiRelativeTime } from '@kimen/react-native/ki-relative-time';
import { act, screen } from '@testing-library/react-native';
import { AppState, I18nManager } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { announce, styles } from './support.js';

const now = new Date('2026-11-19T12:00:00Z');
const old = (milliseconds: number) => new Date(+now - milliseconds).toISOString();
const absolute = (date: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(date),
  );

beforeEach(() => {
  jest.useFakeTimers({ now });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    if (event === 'change') listener('active');
    return { remove: jest.fn() };
  });
});
afterEach(() => {
  jest.useRealTimers();
});

it('S4 formats automatic and numeric wording for the same timestamp', async () => {
  const date = old(86_400_000);
  await renderData(
    <>
      <KiRelativeTime date={date} />
      <KiRelativeTime date={date} numeric="always" />
    </>,
  );
  expect(
    screen.getByText(new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(-1, 'day')),
  ).toBeOnTheScreen();
  expect(screen.getByText(new Intl.RelativeTimeFormat().format(-1, 'day'))).toBeOnTheScreen();
});

it('S5 crosses the formatting threshold from relative to absolute in the foreground', async () => {
  const date = old(59_000);
  await renderData(<KiRelativeTime date={date} sync threshold={60} />);
  expect(screen.getByText(new Intl.RelativeTimeFormat().format(-59, 'second'))).toBeOnTheScreen();
  await act(() => {
    jest.advanceTimersByTime(1_000);
  });
  expect(screen.getByText(absolute(date))).toBeOnTheScreen();
});

it('S6 S7 freezes static wording and clears invalid dates on the same instance', async () => {
  const date = old(60_000);
  const view = await renderData(<KiRelativeTime date={date} />);
  const wording = new Intl.RelativeTimeFormat().format(-1, 'minute');
  await act(() => {
    jest.advanceTimersByTime(60_000);
  });
  await view.rerender(dataView(<KiRelativeTime date={date} />));
  expect(screen.getByText(wording)).toBeOnTheScreen();
  await view.rerender(dataView(<KiRelativeTime date="2026-02-30" />));
  expect(screen.queryByText(wording)).toBeNull();
});

it('S8 S10 S11 exposes a quiet absolute name, normal scaling and RTL direction', async () => {
  const spoken = announce();
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const date = old(60_000);
  await renderData(<KiRelativeTime date={date} />);
  const time = screen.getByLabelText(absolute(date));
  expect(styles(time)).toMatchObject({ writingDirection: 'rtl' });
  expect(time.props.focusable).toBeUndefined();
  expect(time.props.allowFontScaling).not.toBe(false);
  expect(time.props.accessibilityLiveRegion).toBeUndefined();
  expect(spoken).not.toHaveBeenCalled();
});

it('S4 S5 S6 displays the absolute date for either numeric mode without subscribing to refresh on Hermes', async () => {
  const subscribe = jest.spyOn(AppState, 'addEventListener');
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'RelativeTimeFormat');
  Reflect.deleteProperty(Intl, 'RelativeTimeFormat');
  try {
    const date = old(59_000);
    const view = await renderData(<KiRelativeTime date={date} numeric="auto" threshold={60} />);
    const initialSubscriptions = subscribe.mock.calls.length;
    await view.rerender(
      dataView(<KiRelativeTime date={date} numeric="auto" sync threshold={60} />),
    );
    expect(screen.getByText(absolute(date))).toBeOnTheScreen();
    await view.rerender(
      dataView(<KiRelativeTime date={date} numeric="always" sync threshold={60} />),
    );
    await act(() => {
      jest.advanceTimersByTime(60_000);
    });
    expect(screen.getByText(absolute(date))).toBeOnTheScreen();
    expect(subscribe).toHaveBeenCalledTimes(initialSubscriptions);
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'RelativeTimeFormat', descriptor);
  }
});
