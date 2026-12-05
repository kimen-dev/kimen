import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps. Increases use the pinned gzip measurement plus 64 B.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 5_033],
  ['./ki-chip', 3_132], // Accessible chip names. 3,068 B gzip + 64 B.
  ['./ki-code-block', 6_287], // Approved CodeBlock cap with pinned gzip.
  ['./ki-copy-button', 4_907], // Approved CopyButton cap with pinned gzip.
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_638], // Authored form actions. 3,574 B gzip + 64 B.
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_447],
  ['./ki-markdown', 12_650],
  ['./ki-skeleton', 1_625],
  // Keep the larger approved source cap after combining the lots.
  ['./ki-source', 4_094],
  ['./ki-sources', 5_638],
  ['./ki-spinner', 1_677],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
