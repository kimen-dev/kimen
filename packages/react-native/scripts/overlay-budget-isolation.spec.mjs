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
  ['./ki-avatar', 1_939],
  ['./ki-badge', 875],
  ['./ki-button-group', 5_033],
  ['./ki-chip', 3_746],
  ['./ki-code-block', 8_909],
  ['./ki-copy-button', 6_561],
  ['./ki-counter', 1_713],
  ['./ki-divider', 725],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 5_529],
  ['./ki-indicator', 1_271],
  ['./ki-link', 3_254],
  ['./ki-markdown', 15_493],
  ['./ki-skeleton', 1_625],
  // Rebase sources after merging shared hover controls.
  ['./ki-source', 4_355],
  ['./ki-sources', 5_924],
  ['./ki-spinner', 1_677],
  ['./ki-status', 1_374],
  ['./ki-suggestions', 896],
])('retains the approved %s cap', (entry, cap) => {
  expect(budgets[entry]).toBe(cap);
});

// Representative increases use the same pinned compressor as the package size gate.
it.each([
  ['./ki-menu', 13_818],
  ['./ki-notification-center', 17_850],
])('keeps exactly 64 B above the measured %s size', (entry, measured) => {
  expect(budgets[entry]).toBe(measured + 64);
});
