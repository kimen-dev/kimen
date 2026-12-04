import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps, including toolbar overflow and GenUI child identity.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 4_899],
  ['./ki-chip', 2_813],
  ['./ki-code-block', 5_697],
  ['./ki-copy-button', 4_286],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_173],
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_381],
  ['./ki-markdown', 12_651],
  ['./ki-skeleton', 1_625],
  // The source entries measure 4,030 B and 5,574 B with pinned gzip. Reserve 64 B.
  ['./ki-source', 4_094],
  ['./ki-sources', 5_638],
  ['./ki-spinner', 1_677],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
