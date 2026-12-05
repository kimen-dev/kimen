import { gzipSync } from 'node:zlib';
import { expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };

import { bundleNativeEntry } from './size.mjs';

it.each(['menu', 'confirmation', 'notification-center', 'filter-bar', 'citation'])(
  'keeps the production %s consumer below 10,000 gzip bytes',
  (name) => {
    const { contents } = bundleNativeEntry(`./ki-${name}`).outputFiles[0];
    expect(gzipSync(contents, { level: 9 }).length).toBeLessThan(10_000);
  },
);

// Production consumer caps. Increases use the measured bundled-zlib size plus 64 B.
it.each([
  ['./ki-avatar', 1_675],
  ['./ki-badge', 875],
  ['./ki-button-group', 1_712],
  ['./ki-chip', 3_011],
  ['./ki-code-block', 6_052],
  ['./ki-copy-button', 4_659],
  ['./ki-counter', 1_150],
  ['./ki-divider', 625],
  ['./ki-feature-icon', 975],
  ['./ki-icon', 800],
  ['./ki-icon-button', 3_882],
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

// Record the bundled-zlib measurements for representative rebased entries.
it.each([
  ['./ki-dialog', 4_563],
  ['./ki-wizard', 16_544],
  ['./theme', 1_473],
])('keeps exactly 64 B above the measured %s size', (entry, measured) => {
  expect(budgets[entry]).toBe(measured + 64);
});
