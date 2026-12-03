import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

it('enforces the approved KiForm consumer cap', () => {
  expect(budgets['./ki-form']).toBe(11_093);
});
