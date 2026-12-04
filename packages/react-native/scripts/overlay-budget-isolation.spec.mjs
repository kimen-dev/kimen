import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps. Increases use the measured bundled-zlib size plus 64 B.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 4_908],
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_754],
  ['./ki-copy-button', 4_356],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_306],
  ['./ki-indicator', 1_200],
  // Pagination observes links created by independently committed slots. 2,383 B gzip + 64 B.
  ['./ki-link', 2_447],
  ['./ki-markdown', 12_445],
  ['./ki-skeleton', 1_625],
  // The merged source entries measure 3,964 B and 5,461 B, with 64 B reserve.
  ['./ki-source', 4_028],
  ['./ki-sources', 5_525],
  ['./ki-spinner', 1_600],
  ['./ki-status', 1_300],
  ['./ki-suggestions', 700],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});
