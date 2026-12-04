import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps. Increases use the measured bundled-zlib size plus 64 B.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 4_908],
  ['./ki-chip', 3_044], // Accessible chip names. 2,980 B gzip + 64 B.
  ['./ki-code-block', 6_079], // Includes CopyButton. 6,015 B gzip + 64 B.
  ['./ki-copy-button', 4_677], // Wrapped copy labels. 4,613 B gzip + 64 B.
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_306],
  ['./ki-indicator', 1_200],
  ['./ki-link', 2_447],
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
