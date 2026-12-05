import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Reviewed consumer caps. Pointer feedback rebases affected bundles to measured gzip + 64 B.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 4_914],
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_764],
  ['./ki-copy-button', 4_386],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_284],
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_300],
  ['./ki-skeleton', 1_625],
  ['./ki-source', 4_129],
  ['./ki-sources', 5_641],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
