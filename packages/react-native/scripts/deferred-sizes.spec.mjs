import { expect, it } from 'vitest';
import * as sizes from './size.mjs';

it('separately measures the schema-field chunk by its logical name', () => {
  const split = sizes.measureNativeSplit('./ki-wizard-step');
  expect(split.initial).toBeLessThan(10_000);
  expect(split.deferred['form-schema-field']).toBeGreaterThan(0);
  expect(Object.keys(split.deferred).every((name) => !/-[A-Z0-9]{8}$/u.test(name))).toBe(true);
});

it('rejects a deferred overage, an uncapped chunk and a stale cap independently', () => {
  expect(
    sizes.deferredBudgetErrors(
      { 'form-schema-field': 5_300, 'shared:form-schema-field': 500 },
      { 'form-schema-field': 5_200, 'retired-panel': 600 },
    ),
  ).toEqual([
    'form-schema-field: 5300 B gzip exceeds the budget of 5200 B',
    'shared:form-schema-field: missing deferred budget',
    'retired-panel: deferred budget has no output',
  ]);
});
