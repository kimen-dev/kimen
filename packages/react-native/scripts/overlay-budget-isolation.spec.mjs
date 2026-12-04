import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps, including toolbar overflow and GenUI child identity.
it.each([
  ['./ki-avatar', 1_744],
  ['./ki-badge', 875],
  ['./ki-button-group', 1_717],
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_712],
  ['./ki-copy-button', 4_311],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_217],
  ['./ki-indicator', 1_281],
  ['./ki-link', 2_381],
  ['./ki-skeleton', 1_625],
  ['./ki-source', 3_921],
  ['./ki-sources', 5_460],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_384],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
