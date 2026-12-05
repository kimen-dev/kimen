// @native:ki-calendar
// @native:ki-date-picker
// @spec:234-ki-calendar
// @spec:124-ki-date-picker
// @spec:289-react-native-date-time-composites
import { afterEach, beforeAll, beforeEach, expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { registerLocaleSubdivisions } from '@kimen/react-native/locale-subdivisions';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { tokens as datePicker } from '@kimen/react-native/theme/onmars/ki-date-picker';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderData } from './data-support.js';
import { first, hosts } from './support.js';

const localeDescriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
const firstHeading = () =>
  first(hosts('Text').filter(({ props }) => props.role === 'columnheader')).props
    .accessibilityLabel;
const exactWeekdays = [
  ['en-US-u-rg-gbfoo', 'Sunday'],
  ['en-US-u-rg-419zzzz', 'Sunday'],
  ['en-u-sd-gbfoo', 'Sunday'],
  ['en-GB-u-rg-cn71', 'Sunday'],
  ['en-GB-u-rg-usca', 'Sunday'],
  ['en-u-sd-gbeng', 'Monday'],
  ['de-u-rg-cn71', 'Sonntag'],
  ['de-u-rg-twzzzz', 'Sonntag'],
  ['de-u-sd-cn71', 'Montag'],
  ['de-u-sd-twzzzz', 'Montag'],
] as const;

beforeAll(registerLocaleSubdivisions);

beforeEach(() => {
  Reflect.deleteProperty(Intl, 'Locale');
  // Exercise raw subdivision aliases on engines that preserve the input spelling.
  jest.spyOn(Intl, 'getCanonicalLocales').mockImplementation((value) => [String(value)]);
  jest
    .spyOn(Intl.DateTimeFormat, 'supportedLocalesOf')
    .mockImplementation((value) => [String(value)]);
});

afterEach(() => {
  if (localeDescriptor) Object.defineProperty(Intl, 'Locale', localeDescriptor);
  jest.restoreAllMocks();
});

it.each(exactWeekdays)(
  '[234 S2] validates %s in Calendar with registration',
  async (locale, weekday) => {
    await renderData(<KiCalendar date="2026-11-18" view="week" locale={locale} />, [calendar]);
    expect(firstHeading()).toBe(weekday);
  },
);

it.each(exactWeekdays)(
  '[124 S11] [289 S4] validates %s in Date Picker with registration',
  async (locale, weekday) => {
    await renderData(<KiDatePicker label="Departure" value="2026-11-18" locale={locale} />, [
      calendar,
      datePicker,
      input,
    ]);
    await fireEvent.press(screen.getByRole('button', { name: /^Change date/ }));
    expect(firstHeading()).toBe(weekday);
  },
);
