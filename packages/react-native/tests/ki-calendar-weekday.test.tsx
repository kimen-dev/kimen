// @native:ki-calendar
// @spec:234-ki-calendar
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { dataView, renderData } from './data-support.js';
import { first, hosts } from './support.js';

it('S2 orders weekdays with regional defaults and overrides without Intl.Locale', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    const headers = () => hosts('Text').filter(({ props }) => props.role === 'columnheader');
    const view = await renderData(<KiCalendar date="2026-11-18" view="week" locale="es-ES" />, [
      calendar,
    ]);
    expect(first(headers()).props.accessibilityLabel).toBe('lunes');
    await view.rerender(
      dataView(<KiCalendar date="2026-11-18" view="week" locale="en-US" />, [calendar]),
    );
    expect(first(headers()).props.accessibilityLabel).toBe('Sunday');
    await view.rerender(
      dataView(<KiCalendar date="2026-11-18" view="week" locale="en" />, [calendar]),
    );
    expect(first(headers()).props.accessibilityLabel).toBe('Sunday');
    await view.rerender(
      dataView(<KiCalendar date="2026-11-18" view="week" locale="en-US" firstDayOfWeek={6} />, [
        calendar,
      ]),
    );
    expect(first(headers()).props.accessibilityLabel).toBe('Saturday');
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});

it.each([
  ['en-BU', 'Sunday'],
  ['en-RH', 'Sunday'],
  ['en-YD', 'Sunday'],
  ['en-JT', 'Sunday'],
  ['en-MI', 'Sunday'],
  ['en-NT', 'Sunday'],
  ['en-PU', 'Sunday'],
  ['en-PZ', 'Sunday'],
  ['en-WK', 'Sunday'],
  ['en-US-u-fw-thu', 'Thursday'],
  ['en-US-u-ca-gregory-fw-fri', 'Friday'],
  ['en-840', 'Sunday'],
  ['en-004', 'Saturday'],
  ['en-462', 'Friday'],
  ['en-GB-u-rg-uszzzz', 'Sunday'],
  ['en-GB-u-rg-usca', 'Sunday'],
  ['en-US-u-rg-zzzzzz', 'Sunday'],
  ['en-US-u-rg-gbfoo', 'Monday'],
  ['en-US-u-rg-419zzzz', 'Sunday'],
  ['en-u-sd-gbfoo', 'Monday'],
  ['en-GB-u-rg-cn71', 'Sunday'],
  ['en-US-u-rg-gbzzzz', 'Monday'],
  ['en-US-u-fw-sat-rg-gbzzzz', 'Saturday'],
])('S2 resolves weekday fallback for %s', async (locale, weekday) => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    // Model a Hermes backend that returns the original spelling, including deprecated regions.
    if (/^en-[A-Z]{2}$/u.test(locale) || locale === 'en-GB-u-rg-cn71') {
      jest.spyOn(Intl, 'getCanonicalLocales').mockImplementation((value) => {
        if (locale === 'en-BU') throw new RangeError('Region alias rejected');
        return [String(value)];
      });
      jest
        .spyOn(Intl.DateTimeFormat, 'supportedLocalesOf')
        .mockImplementation((value) => [String(value)]);
    }
    await renderData(<KiCalendar date="2026-11-18" view="week" locale={locale} />, [calendar]);
    const headers = hosts('Text').filter(({ props }) => props.role === 'columnheader');
    expect(first(headers).props.accessibilityLabel).toBe(weekday);
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});

it.each(['en_US', 'zz-AF-u-fw-sat'])(
  'S2 uses the device locale throughout when %s is rejected',
  async (locale) => {
    const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
    const device = new Intl.DateTimeFormat('en-US').resolvedOptions();
    jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue(device);
    Reflect.deleteProperty(Intl, 'Locale');
    try {
      const date = '2026-11-18';
      const view = await renderData(<KiCalendar date={date} view="week" />, [calendar]);
      const headings = () =>
        hosts('Text')
          .filter(({ props }) => props.role === 'columnheader')
          .map(({ props }) => props.accessibilityLabel);
      expect(first(headings())).toBe('Sunday');
      const deviceHeadings = headings();
      await view.rerender(
        dataView(<KiCalendar date={date} view="week" locale={locale} />, [calendar]),
      );
      expect(headings()).toEqual(deviceHeadings);
    } finally {
      if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
    }
  },
);

it('S2 keeps prefix validation when the opt-in entry is imported without registration', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    await import('@kimen/react-native/locale-subdivisions');
    await renderData(<KiCalendar date="2026-11-18" view="week" locale="en-US-u-rg-gbfoo" />, [
      calendar,
    ]);
    const headings = hosts('Text').filter(({ props }) => props.role === 'columnheader');
    expect(first(headings).props.accessibilityLabel).toBe('Monday');
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});

it.each(['modern week info', 'legacy constructor', 'missing constructor'] as const)(
  'S2 honors fw and an explicit weekday override with %s',
  async (shape) => {
    const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
    class LegacyLocale {
      maximize() {
        return { region: 'ES' };
      }
    }
    class ModernLocale extends LegacyLocale {
      getWeekInfo() {
        return { firstDay: 5 };
      }
    }
    if (shape === 'missing constructor') Reflect.deleteProperty(Intl, 'Locale');
    else
      Object.defineProperty(Intl, 'Locale', {
        configurable: true,
        value: shape === 'legacy constructor' ? LegacyLocale : ModernLocale,
      });
    try {
      const props = { date: '2026-11-18', view: 'week', locale: 'es-ES-u-fw-sat' } as const;
      const view = await renderData(<KiCalendar {...props} />, [calendar]);
      const firstDay = () =>
        first(hosts('Text').filter(({ props }) => props.role === 'columnheader')).props
          .accessibilityLabel;
      expect(firstDay()).toBe(shape === 'modern week info' ? 'viernes' : 'sábado');
      await view.rerender(dataView(<KiCalendar {...props} firstDayOfWeek={1} />, [calendar]));
      expect(firstDay()).toBe('lunes');
    } finally {
      if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
      else Reflect.deleteProperty(Intl, 'Locale');
    }
  },
);

it.each(['modern week info', 'legacy constructor', 'missing constructor'] as const)(
  'S2 uses the canonical fw keyword with %s',
  async (shape) => {
    const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
    const RealLocale = Intl.Locale;
    class LegacyLocale {
      constructor(private readonly tag: string) {}
      toString() {
        return new RealLocale(this.tag).toString();
      }
    }
    class ModernLocale extends LegacyLocale {
      getWeekInfo() {
        const first = /-fw-(fri|sat)(?:-|$)/u.exec(this.toString().split('-x-')[0] ?? '')?.[1];
        return { firstDay: first === 'fri' ? 5 : first === 'sat' ? 6 : 1 };
      }
    }
    if (shape === 'missing constructor') Reflect.deleteProperty(Intl, 'Locale');
    else
      Object.defineProperty(Intl, 'Locale', {
        configurable: true,
        value: shape === 'legacy constructor' ? LegacyLocale : ModernLocale,
      });
    try {
      const feed = (locale: string) => <KiCalendar date="2026-11-18" view="week" locale={locale} />;
      const view = await renderData(feed('es-ES'), [calendar]);
      for (const [locale, weekday] of [
        ['es-ES-u-fw-invalid-fw-sat', 'lunes'],
        ['es-ES-u-fw-fri-fw-sat', 'viernes'],
        ['es-ES-u-fw-sat-ca-gregory-fw-fri', 'sábado'],
        ['es-ES-x-u-fw-sat', 'lunes'],
      ] as const) {
        await view.rerender(dataView(feed(locale), [calendar]));
        const headers = hosts('Text').filter(({ props }) => props.role === 'columnheader');
        expect(first(headers).props.accessibilityLabel).toBe(weekday);
      }
    } finally {
      if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
    }
  },
);
