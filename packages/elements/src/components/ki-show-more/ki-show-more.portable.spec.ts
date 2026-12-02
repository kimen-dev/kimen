import { expect, it } from 'vitest';
import { disclosureCodeLineCount, disclosureLineLimit } from './ki-show-more.expansion';

it('uses disclosure defaults and ignores one final newline in code', () => {
  expect(disclosureLineLimit(undefined, 'text')).toBe(3);
  expect(disclosureLineLimit(Number.NaN, 'code')).toBe(6);
  expect(disclosureLineLimit(2.5, 'code')).toBe(2);
  expect(disclosureCodeLineCount('one\r\n\r\nthree\r\n')).toBe(3);
});
