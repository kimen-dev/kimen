// @spec:124-ki-date-picker
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calendarLocale,
  daysForMonth,
  formatValue,
  moveDate,
  normalizeValue,
  parseEntry,
} from './ki-date-picker.dates';
import { firstWeekday } from './ki-date-picker.week-data';
import { prepareWeekData, webFirstWeekday } from './ki-date-picker.week-data.web';
import { subdivisionCodes, subdivisionRegions } from './ki-date-picker.subdivision-data';

function subdivisionResponse(): Response {
  return Response.json({ subdivisionCodes, subdivisionRegions });
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() => Promise.resolve(subdivisionResponse())),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('date value', () => {
  it('treats a removed value attribute as empty', () => {
    expect(normalizeValue(null, 'single')).toBe('');
  });

  it.each(['2026-02-29', '2026-11-31', '0000-01-01', '2026-1-05'])(
    'rejects impossible or noncanonical ISO date %s',
    (value) => {
      expect(normalizeValue(value, 'single')).toBeUndefined();
    },
  );

  it('keeps leap days and civil years below 100', () => {
    expect(normalizeValue('0004-02-29', 'single')).toBe('0004-02-29');
  });

  it('orders range endpoints and accepts equal endpoints', () => {
    expect(normalizeValue('2026-11-20/2026-11-12', 'range')).toBe('2026-11-12/2026-11-20');
    expect(normalizeValue('2026-11-12/2026-11-12', 'range')).toBe('2026-11-12/2026-11-12');
  });

  it('rejects a partial range', () => {
    expect(normalizeValue('2026-11-12', 'range')).toBeUndefined();
  });

  it('rejects out-of-bounds endpoints and inverted bounds', () => {
    expect(normalizeValue('2026-11-12/2026-11-20', 'range', '2026-11-13')).toBeUndefined();
    expect(normalizeValue('2026-11-20', 'single', '2026-11-21', '2026-11-19')).toBeUndefined();
  });
});

describe('localized entry', () => {
  it.each([
    ['en-GB', '20/11/2026'],
    ['en-US', '11/20/2026'],
    ['de-DE', '20.11.2026'],
    ['ja-JP', '2026/11/20'],
    ['ar-EG', '٢٠/١١/٢٠٢٦'],
  ])('parses the date order and digits in %s', (locale, entry) => {
    expect(parseEntry(entry, 'single', calendarLocale(locale))).toBe('2026-11-20');
  });

  it('round-trips ISO dates through Gregorian localized range text', () => {
    const locale = calendarLocale('th-TH');
    const range = '2026-11-12/2026-11-20';
    expect(parseEntry(formatValue(range, locale), 'range', locale)).toBe(range);
  });

  it('uses the page language when the supplied locale is malformed', () => {
    expect(calendarLocale('not_a_locale', 'en-GB')).toBe('en-GB');
  });

  it('resolves the week start and allows Sunday as an explicit override', () => {
    expect(firstWeekday('en-GB')).toBe(1);
    expect(firstWeekday('en-US')).toBe(0);
    expect(firstWeekday('en-GB', 0)).toBe(0);
  });

  it.each([
    ['en-840', 0],
    ['en-004', 6],
    ['en-462', 5],
    ['en-GB-u-rg-uszzzz', 0],
    ['en-GB-u-rg-usca', 0],
    ['en-US-u-rg-zzzzzz', 0],
    ['en-US-u-rg-gbfoo', 0],
    ['en-GB-u-rg-004zzzz', 6],
    ['en-US-u-rg-419zzzz', 0],
    ['en-GB-u-fw-thu-rg-uszzzz', 4],
    ['en-US-u-rg-invalid', 0],
    ['en-GB-x-u-fw-thu', 1],
    ['en-US-u-fw-invalid-fw-sat', 0],
    ['en-US-u-ca-iso8601', 1],
    ['en-u-sd-gbeng', 1],
    ['en-u-sd-gbfoo', 0],
    ['en', 0],
    ['ars', 0],
    ['en-536', 0],
    ['ckb-536', 6],
    ['fa', 6],
    ['dv', 5],
    ['zh-Hant', 0],
    ['zh-Hans', 1],
    ['es-419', 1],
  ] as const)('S11 uses the CLDR fallback for %s without Intl.Locale', async (locale, weekday) => {
    vi.stubGlobal('Intl', { getCanonicalLocales: Intl.getCanonicalLocales, Locale: undefined });
    try {
      await prepareWeekData(locale);
      expect(webFirstWeekday(locale)).toBe(weekday);
      expect(webFirstWeekday(locale, 3)).toBe(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([
    ['ars', 0],
    ['en-536', 0],
    ['ckb-536', 6],
    ['ckb-u-rg-536zzzz', 6],
    ['en-GB-u-rg-cn71', 0],
    ['en-GB-u-sd-cn71', 1],
  ] as const)(
    'S11 resolves %s when canonicalization preserves the source',
    async (locale, expected) => {
      vi.stubGlobal('Intl', {
        getCanonicalLocales: (value: string) => [value],
        Locale: undefined,
      });
      try {
        await prepareWeekData(locale);
        expect(webFirstWeekday(locale)).toBe(expected);
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it.each(['engine', 'source'] as const)(
    'S11 applies the same rg and sd rules to subdivision aliases with %s canonicalization',
    async (canonicalization) => {
      const { prepareWeekData, webFirstWeekday } = await import('./ki-date-picker.week-data.web');
      const getCanonicalLocales =
        canonicalization === 'engine' ? Intl.getCanonicalLocales : (value: string) => [value];
      vi.stubGlobal('Intl', { getCanonicalLocales, Locale: undefined });
      try {
        await prepareWeekData('de-u-rg-cn71');
        expect(webFirstWeekday('de-u-rg-cn71')).toBe(0);
        expect(webFirstWeekday('de-u-rg-twzzzz')).toBe(0);
        expect(webFirstWeekday('de-u-sd-cn71')).toBe(1);
        expect(webFirstWeekday('de-u-sd-twzzzz')).toBe(1);
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it('fetches subdivision data only when the week fallback needs it', async () => {
    vi.resetModules();
    const { prepareWeekData, webFirstWeekday } = await import('./ki-date-picker.week-data.web');
    class ModernLocale {
      getWeekInfo() {
        return { firstDay: 5 };
      }
    }
    class LegacyWeekInfo {
      weekInfo = { firstDay: 6 };
    }
    const canon = Intl.getCanonicalLocales;
    try {
      vi.stubGlobal('Intl', { getCanonicalLocales: canon, Locale: ModernLocale });
      expect(prepareWeekData('en-GB')).toBeUndefined();
      expect(webFirstWeekday('en-GB')).toBe(5);
      vi.stubGlobal('Intl', { getCanonicalLocales: canon, Locale: LegacyWeekInfo });
      expect(prepareWeekData('en-GB')).toBeUndefined();
      expect(webFirstWeekday('en-GB')).toBe(6);
      vi.stubGlobal('Intl', { getCanonicalLocales: canon, Locale: undefined });
      const tag = 'en-GB-u-rg-usca';
      expect(prepareWeekData('en-GB')).toBeUndefined();
      expect(prepareWeekData('en-GB-u-rg-uszzzz')).toBeUndefined();
      expect(prepareWeekData('en-GB-x-u-rg-usca')).toBeUndefined();
      expect(prepareWeekData('en-GB-u-fw-tue-rg-usca')).toBeUndefined();
      expect(prepareWeekData(tag, 1)).toBeUndefined();
      const request = prepareWeekData(tag);
      expect(request).toBeInstanceOf(Promise);
      expect(prepareWeekData('en-u-sd-gbeng')).toBe(request);
      await request;
      expect(webFirstWeekday(tag)).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each(['getWeekInfo', 'weekInfo'] as const)(
    'S11 validates explicit subdivision overrides even when Intl.Locale exposes %s',
    async (api) => {
      vi.resetModules();
      const { prepareWeekData, webFirstWeekday } = await import('./ki-date-picker.week-data.web');
      class ModernLocale {
        getWeekInfo() {
          return { firstDay: 1 };
        }
      }
      class LegacyLocale {
        get weekInfo() {
          return { firstDay: 1 };
        }
      }
      vi.stubGlobal('Intl', {
        getCanonicalLocales: Intl.getCanonicalLocales,
        Locale: api === 'getWeekInfo' ? ModernLocale : LegacyLocale,
      });
      try {
        const request = prepareWeekData('en-US-u-rg-gbfoo');
        expect(request).toBeInstanceOf(Promise);
        expect(prepareWeekData('en-u-sd-gbfoo')).toBe(request);
        await request;
        expect(webFirstWeekday('en-US-u-rg-gbfoo')).toBe(0);
        expect(webFirstWeekday('en-US-u-rg-419zzzz')).toBe(0);
        expect(webFirstWeekday('en-u-sd-gbfoo')).toBe(0);
        expect(webFirstWeekday('en-GB-u-rg-usca')).toBe(0);
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it.each(['getWeekInfo', 'weekInfo'] as const)(
    'S11 uses the engine week from %s before and after a failed download',
    async (api) => {
      vi.resetModules();
      const { createWeekStart, prepareWeekData } = await import('./ki-date-picker.week-data.web');
      const info = { firstDay: 7 };
      vi.stubGlobal('Intl', {
        getCanonicalLocales: Intl.getCanonicalLocales,
        Locale: class {
          [api] = api === 'getWeekInfo' ? () => info : info;
        },
      });
      vi.stubGlobal(
        'fetch',
        vi.fn().mockRejectedValue(new TypeError('Subdivision request aborted')),
      );
      const tag = 'en-GB-u-rg-usca';
      try {
        const redraw = vi.fn();
        const week = createWeekStart(redraw);
        expect(week(tag)).toBe(0);
        await expect(prepareWeekData(tag)).resolves.toBe(false);
        expect(week(tag)).toBe(0);
        expect(redraw).not.toHaveBeenCalled();
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it.each(['same', 'another'] as const)(
    'S11 recovers after failure when the %s component resolves a new locale',
    async (owner) => {
      vi.resetModules();
      vi.stubGlobal('Intl', { getCanonicalLocales: Intl.getCanonicalLocales, Locale: undefined });
      const fetchAsset = vi
        .fn<typeof fetch>()
        .mockRejectedValueOnce(new TypeError('Subdivision request aborted'))
        .mockResolvedValueOnce(subdivisionResponse());
      vi.stubGlobal('fetch', fetchAsset);
      try {
        const { createWeekStart, prepareWeekData } = await import('./ki-date-picker.week-data.web');
        const tag = 'en-GB-u-rg-usca';
        const failedUpdate = vi.fn();
        const failed = createWeekStart(failedUpdate);
        expect(failed(tag)).toBe(1);
        await expect(prepareWeekData(tag)).resolves.toBe(false);
        expect(failed(tag)).toBe(1);
        expect(failedUpdate).not.toHaveBeenCalled();

        expect(failed(tag)).toBe(1);
        expect(fetchAsset).toHaveBeenCalledTimes(1);
        expect(failedUpdate).not.toHaveBeenCalled();
        expect(failed(tag)).toBe(1);

        const week = owner === 'same' ? failed : createWeekStart(vi.fn());
        const next = 'en-GB-u-rg-caon';
        expect(week(next)).toBe(1);
        await expect(prepareWeekData(next)).resolves.toBe(true);
        expect(failedUpdate).toHaveBeenCalledTimes(1);
        expect(week(next)).toBe(0);
        expect(failed(tag)).toBe(0);
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it('S11 retries only after a trusted action and redraws everyone waiting for the same table', async () => {
    vi.resetModules();
    vi.stubGlobal('Intl', { getCanonicalLocales: Intl.getCanonicalLocales, Locale: undefined });
    const fetchAsset = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Subdivision request aborted'))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(subdivisionResponse());
    vi.stubGlobal('fetch', fetchAsset);
    try {
      const { createWeekStart, prepareWeekData } = await import('./ki-date-picker.week-data.web');
      const pickerUpdate = vi.fn();
      const calendarUpdate = vi.fn();
      const disconnectedUpdate = vi.fn();
      const picker = createWeekStart(pickerUpdate);
      const calendar = createWeekStart(calendarUpdate);
      const disconnected = createWeekStart(disconnectedUpdate);
      const tag = 'en-GB-u-rg-usca';
      expect(picker(tag)).toBe(1);
      expect(calendar(tag)).toBe(1);
      expect(disconnected(tag)).toBe(1);
      await expect(prepareWeekData(tag)).resolves.toBe(false);
      expect(fetchAsset).toHaveBeenCalledTimes(1);
      disconnected.disconnect();

      picker.retry({ isTrusted: true });
      picker.retry({ isTrusted: true });
      await expect(prepareWeekData(tag)).resolves.toBe(false);
      expect(fetchAsset).toHaveBeenCalledTimes(2);
      expect(pickerUpdate).not.toHaveBeenCalled();

      expect(picker(tag)).toBe(1);
      picker.retry({ isTrusted: false });
      expect(fetchAsset).toHaveBeenCalledTimes(2);
      expect(pickerUpdate).not.toHaveBeenCalled();

      picker.retry({ isTrusted: true });
      await expect(prepareWeekData(tag)).resolves.toBe(true);
      expect(fetchAsset).toHaveBeenCalledTimes(3);
      for (const [url, options] of fetchAsset.mock.calls) {
        expect(url).toBeInstanceOf(URL);
        expect((url as URL).pathname).toMatch(/ki-date-picker\.subdivisions\.json$/u);
        expect(options).toEqual({ cache: 'no-store' });
      }
      expect(pickerUpdate).toHaveBeenCalledTimes(1);
      expect(calendarUpdate).toHaveBeenCalledTimes(1);
      expect(disconnectedUpdate).not.toHaveBeenCalled();
      expect(picker(tag)).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects ambiguous short years and invalid calendar dates', () => {
    expect(parseEntry('20/11/26', 'single', 'en-GB')).toBeUndefined();
    expect(parseEntry('31/02/2026', 'single', 'en-GB')).toBeUndefined();
  });
});

describe('calendar navigation', () => {
  it('creates six weeks including adjacent months in locale order', () => {
    const weeks = daysForMonth('2026-11-12', 1);
    expect(weeks.map((week) => week.length)).toEqual([7, 7, 7, 7, 7, 7]);
    expect(weeks[0]?.[0]).toBe('2026-10-26');
    expect(weeks[5]?.[6]).toBe('2026-12-06');
  });

  it('does not create out-of-domain ISO dates at the civil year edges', () => {
    expect(daysForMonth('0001-01-01', 0)[0]?.[0]).toBeUndefined();
    expect(daysForMonth('9999-12-31', 1)[5]?.[6]).toBeUndefined();
  });

  it('clamps the month and year jumps at the end of shorter months', () => {
    expect(moveDate('2026-01-31', 'PageDown', 1, false, false)).toBe('2026-02-28');
    expect(moveDate('2024-02-29', 'PageUp', 1, true, false)).toBe('2023-02-28');
  });

  it('uses the first available day for a bounded week and reverses visual RTL arrows', () => {
    expect(moveDate('2026-11-12', 'Home', 1, false, false, '2026-11-11')).toBe('2026-11-11');
    expect(moveDate('2026-11-12', 'ArrowRight', 1, false, true)).toBe('2026-11-11');
  });
});
