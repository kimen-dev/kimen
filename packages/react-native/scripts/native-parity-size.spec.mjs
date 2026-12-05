import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import policy from './fixtures/native-parity-size-policy.json' with { type: 'json' };

it.each(Object.entries(policy))(
  'retains the main cap or measured allowance for %s',
  (entry, details) => {
    if (details.measured === undefined) {
      expect(budgets[entry]).toBeLessThanOrEqual(details.main);
    } else {
      expect(details.measured).toBeGreaterThan(details.main);
      expect(details.cause).toBeTruthy();
      expect(budgets[entry]).toBe(details.measured + 64);
    }
  },
);
