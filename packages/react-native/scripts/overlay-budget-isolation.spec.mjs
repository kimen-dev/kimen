import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

// Production consumer caps. Increases use the measured bundled-zlib size plus 64 B.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 1_712],
  ['./ki-chip', 2_725],
  ['./ki-code-block', 5_966],
  ['./ki-copy-button', 4_577],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_682],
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

// Record the bundled-zlib measurements for representative rebased entries.
it.each([
  ['./ki-dialog', 4_315],
  ['./ki-wizard', 16_539],
  ['./theme', 1_444],
])('keeps exactly 64 B above the measured %s size', (entry, measured) => {
  expect(budgets[entry]).toBe(measured + 64);
});
