import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Guard the approved production caps, including measured increases from shared controls.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 4_815], // I8 measured 4,751 B.
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_542],
  ['./ki-copy-button', 4_160],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_103], // I8 measured 3,039 B.
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_300],
  ['./ki-skeleton', 1_625],
  ['./ki-source', 3_921],
  ['./ki-sources', 5_382],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
