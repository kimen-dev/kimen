import { expect, it } from 'vitest';
import { numberFormatOptions } from './ki-format-number.options';

it('uses currency unless an explicit format takes precedence', () => {
  expect(numberFormatOptions({}).style).toBe('decimal');
  expect(numberFormatOptions({ currency: 'EUR' }).style).toBe('currency');
  expect(numberFormatOptions({ currency: 'EUR', formatStyle: 'percent' }).style).toBe('percent');
  expect(
    numberFormatOptions({ formatStyle: 'unit', unit: 'celsius', maximumFractionDigits: 1 }),
  ).toMatchObject({ style: 'unit', unit: 'celsius', maximumFractionDigits: 1 });
});
