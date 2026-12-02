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
