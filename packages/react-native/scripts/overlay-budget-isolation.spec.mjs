import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps, including the shared button support for toolbar overflow.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 4_764],
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_542],
  ['./ki-copy-button', 4_160],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_108],
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_300],
  ['./ki-skeleton', 1_625],
  // Shared hostname validation measures 3,933 B and 5,427 B, with 64 B reserve.
  ['./ki-source', 3_997],
  ['./ki-sources', 5_491],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
