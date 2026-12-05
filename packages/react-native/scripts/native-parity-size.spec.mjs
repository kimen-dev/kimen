import { beforeAll, expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import policy from './fixtures/native-parity-size-policy.json' with { type: 'json' };
import { measureSizes } from './size.mjs';

let sizes;
beforeAll(() => {
  ({ sizes } = measureSizes());
});

it.each(Object.entries(policy))(
  'measures %s against the main cap or justified allowance',
  (entry, details) => {
    expect(sizes[entry]).toBeLessThanOrEqual(budgets[entry]);
    if (details.measured === undefined) {
      expect(budgets[entry]).toBeLessThanOrEqual(details.main);
    } else {
      expect(details.measured).toBeGreaterThan(details.main);
      expect(details.cause).toBeTruthy();
      expect(budgets[entry]).toBe(details.measured + 64);
    }
  },
);
