import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps, including the shared button support for toolbar overflow.
it.each([
  ['./ki-avatar', 1_768],
  ['./ki-badge', 875],
  ['./ki-button-group', 4_764],
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_781],
  ['./ki-copy-button', 4_314],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_224],
  ['./ki-indicator', 1_325],
  ['./ki-link', 2_300],
  ['./ki-skeleton', 1_625],
  ['./ki-source', 3_921],
  ['./ki-sources', 5_382],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_429],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
