// @native:ki-format-number
// @spec:093-ki-format
import { expect, it, jest } from '@jest/globals';
import { KiFormatNumber } from '@kimen/react-native/ki-format-number';
import { screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { styles } from './support.js';

it('S3 formats decimal, currency, percent, unit and compact values with Intl', async () => {
  await renderData(
    <>
      <KiFormatNumber value={1234.5} minimumFractionDigits={2} />
      <KiFormatNumber value={49} currency="EUR" />
      <KiFormatNumber value={0.496} formatStyle="percent" maximumFractionDigits={1} />
      <KiFormatNumber value={23} formatStyle="unit" unit="celsius" />
      <KiFormatNumber value={59320} notation="compact" />
    </>,
  );
  const format = (value: number, options: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(undefined, options).format(value);
  for (const [value, options] of [
    [1234.5, { minimumFractionDigits: 2 }],
    [49, { style: 'currency', currency: 'EUR' }],
    [0.496, { style: 'percent', maximumFractionDigits: 1 }],
    [23, { style: 'unit', unit: 'celsius' }],
    [59320, { notation: 'compact' }],
  ] as const) {
    expect(screen.getByText(format(value, options))).toBeOnTheScreen();
  }
});

it('S7 removes non-finite numbers and unsupported options when updated', async () => {
  const view = await renderData(<KiFormatNumber value={12} />);
  expect(screen.getByText('12')).toBeOnTheScreen();
  await view.rerender(dataView(<KiFormatNumber value={Infinity} />));
  expect(screen.queryByText('12')).toBeNull();
  await view.rerender(dataView(<KiFormatNumber value={12} formatStyle="unit" unit="unknown" />));
  expect(screen.queryByText('12')).toBeNull();
});

it('S8 S11 keeps tabular RTL text out of hardware traversal', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderData(<KiFormatNumber value={12} />);
  const value = screen.getByText('12');
  expect(styles(value)).toMatchObject({ writingDirection: 'rtl', fontVariant: ['tabular-nums'] });
  expect(value.props.focusable).toBeUndefined();
  expect(value.props.allowFontScaling).not.toBe(false);
});

it('S3 uses browser compact notation when the platform ignores the option', async () => {
  const NumberFormat = Intl.NumberFormat;
  const formatter = jest.spyOn(Intl, 'NumberFormat').mockImplementation((locale, options) => {
    if (options?.notation === 'compact') return new NumberFormat('en-US');
    return new NumberFormat(locale, options);
  });
  await renderData(<KiFormatNumber value={59320} notation="compact" />);
  expect(formatter).toHaveBeenCalledWith(
    undefined,
    expect.objectContaining({ notation: 'compact' }),
  );
  expect(screen.getByText('59K')).toBeOnTheScreen();
});

it('S3 keeps the original compact measurement visible when Hermes converts the unit', async () => {
  const NumberFormat = Intl.NumberFormat;
  jest.spyOn(Intl, 'NumberFormat').mockImplementation((locale, options) => {
    if (options?.style === 'unit' && options.unit === 'meter') {
      const miles = new NumberFormat('en-US', { ...options, notation: 'standard', unit: 'mile' });
      return Object.defineProperty(new NumberFormat('en-US', options), 'format', {
        value: (meters: number) => miles.format(meters / 1_609.344),
      });
    }
    return new NumberFormat(locale, options);
  });
  await renderData(
    <KiFormatNumber
      value={59_320}
      formatStyle="unit"
      unit="meter"
      notation="compact"
      maximumFractionDigits={0}
    />,
  );
  expect(screen.getByText('37 mi')).toBeOnTheScreen();
});

it('S3 preserves precision and percent measurement when Hermes rejects the options', async () => {
  const NumberFormat = Intl.NumberFormat;
  const formatter = jest.spyOn(Intl, 'NumberFormat').mockImplementation((locale, options) => {
    if ((options?.minimumFractionDigits ?? 0) > 20 || options?.unit === 'percent')
      throw new RangeError();
    return new NumberFormat(locale, options);
  });
  const view = await renderData(<KiFormatNumber value={25} />);
  expect(screen.getByText('25')).toBeOnTheScreen();
  await view.rerender(dataView(<KiFormatNumber value={25} minimumFractionDigits={21} />));
  expect(screen.getByText('25.000000000000000000000')).toBeOnTheScreen();
  await view.rerender(dataView(<KiFormatNumber value={25} formatStyle="unit" unit="percent" />));
  expect(formatter).toHaveBeenCalledWith(
    undefined,
    expect.objectContaining({ minimumFractionDigits: 21 }),
  );
  expect(formatter).toHaveBeenCalledWith(undefined, expect.objectContaining({ unit: 'percent' }));
  expect(screen.getByText('25%')).toBeOnTheScreen();
});

it('S3 matches standard rounding under old Hermes compact and precision limits', async () => {
  const NumberFormat = Intl.NumberFormat;
  jest.spyOn(Intl, 'NumberFormat').mockImplementation((locale, options) => {
    if ((options?.maximumFractionDigits ?? 0) > 20) throw new RangeError();
    if (options?.notation === 'compact')
      return new NumberFormat(locale, { ...options, notation: 'standard' });
    return new NumberFormat(locale, options);
  });
  const cases = [
    [0.012345, { notation: 'compact' }],
    [999950, { notation: 'compact' }],
    [1e-40, { maximumFractionDigits: 21 }],
  ] as const;
  const view = await renderData(<KiFormatNumber />);
  for (const [value, options] of cases) {
    await view.rerender(dataView(<KiFormatNumber value={value} {...options} />));
    expect(screen.getByText(new NumberFormat(undefined, options).format(value))).toBeOnTheScreen();
  }
});

it('S3 keeps localized compact percent punctuation when Hermes ignores notation', async () => {
  const NumberFormat = Intl.NumberFormat;
  jest
    .spyOn(Intl, 'NumberFormat')
    .mockImplementation(
      (locale, options) =>
        new NumberFormat(locale ?? 'fr-FR', { ...options, notation: 'standard' }),
    );
  await renderData(<KiFormatNumber value={-593.2} formatStyle="percent" notation="compact" />);
  const expected = new NumberFormat('fr-FR', { style: 'percent', notation: 'compact' }).format(
    -593.2,
  );
  expect(screen.getByText(expected)).toBeOnTheScreen();
});
