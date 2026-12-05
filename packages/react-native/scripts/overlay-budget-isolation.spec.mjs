import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

import { bundleNativeEntry, measureGzipSize } from './size.mjs';

it.each(['menu', 'confirmation', 'notification-center', 'filter-bar', 'citation'])(
  'keeps the production %s consumer within the merged size budget',
  (name) => {
    const entry = `./ki-${name}`;
    const { contents } = bundleNativeEntry(entry).outputFiles[0];
    expect(measureGzipSize(contents)).toBeLessThanOrEqual(budgets[entry]);
  },
);

// Production consumer caps. Increases use the measured pinned gzip size plus 64 B.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 5_033],
  ['./ki-chip', 3_132],
  ['./ki-code-block', 6_287],
  ['./ki-copy-button', 4_907],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_955],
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

// Representative increases use the same pinned compressor as the package size gate.
it.each([
  ['./ki-menu', 10_204],
  ['./ki-notification-center', 10_379],
])('keeps exactly 64 B above the measured %s size', (entry, measured) => {
  expect(budgets[entry]).toBe(measured + 64);
});
