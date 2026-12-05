import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps, including toolbar overflow and GenUI child identity.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 5_186], // Includes native form action registration.
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_542],
  ['./ki-copy-button', 4_160],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_407], // Includes native form action registration.
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_381],
  ['./ki-skeleton', 1_625],
  ['./ki-source', 3_921],
  ['./ki-sources', 5_460],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
