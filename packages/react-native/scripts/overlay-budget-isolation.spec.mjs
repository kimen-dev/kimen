import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps, including toolbar overflow and GenUI child identity.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 967], // Native caption marker. 903 B gzip + 64 B.
  ['./ki-button-group', 4_908],
  ['./ki-chip', 3_148], // Shared name precedence. 3,084 B gzip + 64 B.
  ['./ki-code-block', 6_079], // Includes CopyButton. 6,015 B gzip + 64 B.
  ['./ki-copy-button', 4_675], // Explicit labels and native caption fallback. 4,611 B gzip + 64 B.
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_108],
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_381], // 2,317 B gzip + 64 B after removing the slot mount observer.
  ['./ki-skeleton', 1_625],
  ['./ki-source', 3_921],
  ['./ki-sources', 5_460],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
